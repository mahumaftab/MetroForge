"""Admin user management routes protected by `manageUsers` permission."""

import re
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies import require_permission
from app.schemas import (
    PaginatedProfilesResponse,
    ProfileOut,
    Role,
    RoleUpdateRequest,
    StatusUpdateRequest,
)
from app.supabase_client import (
    PROFILE_COLUMNS,
    fetch_profile_by_id,
    get_admin_client,
)

router = APIRouter()

# Indefinite ban duration used in Supabase Auth when deactivating an account.
PERMANENT_BAN_DURATION = "876000h"
_POSTGREST_SPECIAL_CHARS = re.compile(r"[,()\\]")


def _load_target_profile(user_id: UUID) -> ProfileOut:
    """Fetch a target user's profile or raise 404 if not found."""
    try:
        profile_data = fetch_profile_by_id(str(user_id))
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load user profile.",
        ) from exc

    if not profile_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    return ProfileOut.model_validate(profile_data)


def _record_audit_log(
    *,
    admin_id: UUID,
    target_user_id: UUID,
    action: str,
    old_value: str,
    new_value: str,
) -> None:
    """Insert an administrative change record into `admin_audit_log`."""
    admin_client = get_admin_client()
    admin_client.table("admin_audit_log").insert(
        {
            "admin_id": str(admin_id),
            "target_user_id": str(target_user_id),
            "action": action,
            "old_value": old_value,
            "new_value": new_value,
        }
    ).execute()


@router.get(
    "/users",
    response_model=PaginatedProfilesResponse,
    summary="List all user profiles with optional search, role filter, and pagination",
)
async def list_users(
    search: str | None = Query(
        default=None,
        description="Case-insensitive search matching full_name or email.",
    ),
    role: Role | None = Query(
        default=None,
        description="Optional exact role filter.",
    ),
    page: int = Query(default=1, ge=1, description="1-based page number."),
    page_size: int = Query(
        default=20,
        ge=1,
        le=100,
        description="Number of profiles per page (default 20, max 100).",
    ),
    _admin_user: ProfileOut = Depends(require_permission("manageUsers")),
) -> PaginatedProfilesResponse:
    """Return a paginated list of user profiles and total matching count."""
    try:
        admin_client = get_admin_client()
        query = admin_client.table("profiles").select(PROFILE_COLUMNS, count="exact")

        if search and search.strip():
            # Strip PostgREST filter delimiters so search input cannot alter filter syntax.
            cleaned_search = _POSTGREST_SPECIAL_CHARS.sub("", search.strip())
            if cleaned_search:
                query = query.or_(
                    f"full_name.ilike.%{cleaned_search}%,email.ilike.%{cleaned_search}%"
                )

        if role is not None:
            query = query.eq("role", role.value)

        start = (page - 1) * page_size
        end = start + page_size - 1

        response = (
            query.order("created_at", desc=True)
            .range(start, end)
            .execute()
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to list users.",
        ) from exc

    rows = getattr(response, "data", None) or []
    total = getattr(response, "count", None)
    items = [ProfileOut.model_validate(row) for row in rows]

    return PaginatedProfilesResponse(
        items=items,
        total=total if isinstance(total, int) else len(items),
        page=page,
        page_size=page_size,
    )


@router.get(
    "/users/{user_id}",
    response_model=ProfileOut,
    summary="Get a single user's profile by ID",
)
async def get_user_by_id(
    user_id: UUID,
    _admin_user: ProfileOut = Depends(require_permission("manageUsers")),
) -> ProfileOut:
    """Return the profile for `user_id`, or 404 if the user does not exist."""
    return _load_target_profile(user_id)


@router.patch(
    "/users/{user_id}/role",
    response_model=ProfileOut,
    summary="Assign a new role to a user",
)
async def update_user_role(
    user_id: UUID,
    payload: RoleUpdateRequest,
    admin_user: ProfileOut = Depends(require_permission("manageUsers")),
) -> ProfileOut:
    """Update `profiles.role` for `user_id` and record an `admin_audit_log` entry."""
    if user_id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot change their own role.",
        )

    target_profile = _load_target_profile(user_id)

    try:
        admin_client = get_admin_client()
        response = (
            admin_client.table("profiles")
            .update({"role": payload.role.value})
            .eq("id", str(user_id))
            .select(PROFILE_COLUMNS)
            .execute()
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update user role.",
        ) from exc

    rows = getattr(response, "data", None) or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    updated_profile = ProfileOut.model_validate(rows[0])

    try:
        _record_audit_log(
            admin_id=admin_user.id,
            target_user_id=user_id,
            action="role_change",
            old_value=target_profile.role.value,
            new_value=updated_profile.role.value,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Role updated, but failed to write audit log.",
        ) from exc

    return updated_profile


@router.patch(
    "/users/{user_id}/status",
    response_model=ProfileOut,
    summary="Activate or deactivate a user account",
)
async def update_user_status(
    user_id: UUID,
    payload: StatusUpdateRequest,
    admin_user: ProfileOut = Depends(require_permission("manageUsers")),
) -> ProfileOut:
    """Update `profiles.is_active`, sync Supabase Auth ban state, and write an audit log."""
    if user_id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot deactivate or change their own account status.",
        )

    target_profile = _load_target_profile(user_id)
    ban_duration = "none" if payload.is_active else PERMANENT_BAN_DURATION

    try:
        admin_client = get_admin_client()
        admin_client.auth.admin.update_user_by_id(
            str(user_id),
            {"ban_duration": ban_duration},
        )
        response = (
            admin_client.table("profiles")
            .update({"is_active": payload.is_active})
            .eq("id", str(user_id))
            .select(PROFILE_COLUMNS)
            .execute()
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update user account status.",
        ) from exc

    rows = getattr(response, "data", None) or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    updated_profile = ProfileOut.model_validate(rows[0])

    try:
        _record_audit_log(
            admin_id=admin_user.id,
            target_user_id=user_id,
            action="status_change",
            old_value=str(target_profile.is_active).lower(),
            new_value=str(updated_profile.is_active).lower(),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Status updated, but failed to write audit log.",
        ) from exc

    return updated_profile

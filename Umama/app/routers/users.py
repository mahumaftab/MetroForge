"""Authenticated user profile, password, and permission routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from supabase_auth.errors import AuthError

from app.dependencies import get_current_user
from app.permissions import PERMISSIONS, can
from app.schemas import (
    ChangePasswordRequest,
    MessageResponse,
    PermissionsResponse,
    ProfileOut,
    UpdateProfileRequest,
)
from app.supabase_client import PROFILE_COLUMNS, get_admin_client, get_anon_client

router = APIRouter()


@router.get(
    "/me",
    response_model=ProfileOut,
    summary="Get the authenticated user's profile",
)
async def get_my_profile(
    current_user: ProfileOut = Depends(get_current_user),
) -> ProfileOut:
    """Return the current authenticated user's profile including role."""
    return current_user


@router.patch(
    "/me",
    response_model=ProfileOut,
    summary="Update the authenticated user's full name",
)
async def update_my_profile(
    payload: UpdateProfileRequest,
    current_user: ProfileOut = Depends(get_current_user),
) -> ProfileOut:
    """Update only `full_name` on the caller's profile; `role` and `is_active` are ignored."""
    try:
        admin_client = get_admin_client()
        response = (
            admin_client.table("profiles")
            .update({"full_name": payload.full_name})
            .eq("id", str(current_user.id))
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
            detail="Failed to update profile.",
        ) from exc

    rows = getattr(response, "data", None) or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found.",
        )

    return ProfileOut.model_validate(rows[0])


@router.post(
    "/me/change-password",
    response_model=MessageResponse,
    summary="Change the authenticated user's password",
)
async def change_my_password(
    payload: ChangePasswordRequest,
    current_user: ProfileOut = Depends(get_current_user),
) -> MessageResponse:
    """Verify `current_password` with Supabase Auth, then set `new_password`."""
    try:
        anon_client = get_anon_client()
        anon_client.auth.sign_in_with_password(
            {
                "email": str(current_user.email),
                "password": payload.current_password,
            }
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except AuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        ) from exc

    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current password.",
        )

    try:
        anon_client.auth.update_user({"password": payload.new_password})
    except AuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to update password.",
        ) from exc

    return MessageResponse(message="Password updated successfully.")


@router.get(
    "/me/permissions",
    response_model=PermissionsResponse,
    summary="List permissions granted to the authenticated user's role",
)
async def get_my_permissions(
    current_user: ProfileOut = Depends(get_current_user),
) -> PermissionsResponse:
    """Return the caller's role and the list of permissions enabled for that role."""
    allowed_permissions = [
        permission
        for permission in PERMISSIONS
        if can(current_user.role, permission)
    ]
    return PermissionsResponse(
        role=current_user.role,
        permissions=allowed_permissions,
    )

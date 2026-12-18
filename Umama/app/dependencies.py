"""FastAPI authentication, role, and permission dependencies."""

from typing import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.permissions import can
from app.schemas import ProfileOut, Role
from app.supabase_client import fetch_profile_by_id, get_anon_client

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> ProfileOut:
    """Validate the Bearer JWT with Supabase and return the active user's profile.

    Raises 401 when the token is missing or invalid, and 403 when `is_active` is false.
    """
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authentication credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials

    try:
        anon_client = get_anon_client()
        auth_response = anon_client.auth.get_user(token)
        supabase_user = getattr(auth_response, "user", None)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if supabase_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        profile_data = fetch_profile_by_id(str(supabase_user.id))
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
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User profile not found.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    profile = ProfileOut.model_validate(profile_data)
    if not profile.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Contact an administrator.",
        )

    return profile


def require_permission(permission: str) -> Callable[..., ProfileOut]:
    """Dependency factory requiring the authenticated user to have `permission`."""

    async def _permission_dependency(
        current_user: ProfileOut = Depends(get_current_user),
    ) -> ProfileOut:
        if not can(current_user.role, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Missing required permission: {permission}.",
            )
        return current_user

    return _permission_dependency


def require_role(*roles: Role) -> Callable[..., ProfileOut]:
    """Dependency factory requiring the authenticated user to hold one of `roles`."""

    async def _role_dependency(
        current_user: ProfileOut = Depends(get_current_user),
    ) -> ProfileOut:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have the required role for this action.",
            )
        return current_user

    return _role_dependency

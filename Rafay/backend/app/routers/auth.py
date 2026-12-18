"""Authentication routes (sign-up, login, logout, refresh, password recovery)."""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from supabase_auth.errors import AuthApiError, AuthError

from app.dependencies import bearer_scheme, get_current_user
from app.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    ProfileOut,
    RefreshRequest,
    ResetPasswordRequest,
    SignUpRequest,
    TokenResponse,
)
from app.supabase_client import (
    fetch_profile_by_id,
    get_admin_client,
    get_anon_client,
)

router = APIRouter()

DEACTIVATED_MESSAGE = "Your account has been deactivated. Contact an administrator."


def _load_active_profile(user_id: str) -> ProfileOut:
    """Load a user profile and enforce `is_active` for login/refresh flows."""
    try:
        profile_data = fetch_profile_by_id(user_id)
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
            detail="Invalid email or password.",
        )

    profile = ProfileOut.model_validate(profile_data)
    if not profile.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=DEACTIVATED_MESSAGE,
        )

    return profile


@router.post(
    "/signup",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
)
async def signup(payload: SignUpRequest) -> MessageResponse:
    """Create a new user in Supabase Auth with `full_name` metadata.

    The database trigger creates the `profiles` row with role `Public Viewer`.
    Client-supplied roles are never accepted.
    """
    try:
        anon_client = get_anon_client()
        response = anon_client.auth.sign_up(
            {
                "email": str(payload.email),
                "password": payload.password,
                "options": {
                    "data": {
                        "full_name": payload.full_name,
                    }
                },
            }
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except AuthApiError as exc:
        message = getattr(exc, "message", str(exc))
        if "already registered" in message.lower() or getattr(exc, "status", None) == 422:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to complete registration.",
        ) from exc
    except AuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to complete registration.",
        ) from exc

    if getattr(response, "user", None) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to complete registration.",
        )

    return MessageResponse(
        message="Account created successfully. Please check your email to confirm your account if verification is required."
    )


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Sign in with email and password",
)
async def login(payload: LoginRequest) -> TokenResponse:
    """Authenticate credentials via a fresh Supabase anon client and return tokens + profile."""
    try:
        anon_client = get_anon_client()
        auth_response = anon_client.auth.sign_in_with_password(
            {
                "email": str(payload.email),
                "password": payload.password,
            }
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except AuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        ) from exc

    session = getattr(auth_response, "session", None)
    auth_user = getattr(auth_response, "user", None)
    if session is None or auth_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    try:
        profile = _load_active_profile(str(auth_user.id))
    except HTTPException as exc:
        if exc.status_code == status.HTTP_403_FORBIDDEN:
            # Clean up the Supabase session issued to a deactivated account.
            try:
                get_admin_client().auth.admin.sign_out(jwt=session.access_token)
            except Exception:
                pass
        raise

    return TokenResponse(
        access_token=session.access_token,
        refresh_token=session.refresh_token,
        token_type="bearer",
        expires_in=getattr(session, "expires_in", None),
        user=profile,
    )


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="End the current authenticated session",
)
async def logout(
    _current_user: ProfileOut = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> MessageResponse:
    """Invalidate the caller's session in Supabase using their Bearer access token."""
    token = credentials.credentials if credentials else ""
    try:
        admin_client = get_admin_client()
        admin_client.auth.admin.sign_out(jwt=token)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to terminate session.",
        ) from exc

    return MessageResponse(message="Logged out successfully.")


@router.post(
    "/refresh",
    response_model=TokenResponse,
    summary="Refresh an access token",
)
async def refresh_token(payload: RefreshRequest) -> TokenResponse:
    """Exchange a valid refresh token for a new access and refresh token pair."""
    try:
        anon_client = get_anon_client()
        auth_response = anon_client.auth.refresh_session(payload.refresh_token)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except AuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        ) from exc

    session = getattr(auth_response, "session", None)
    auth_user = getattr(auth_response, "user", None)
    if session is None or auth_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    profile = _load_active_profile(str(auth_user.id))

    return TokenResponse(
        access_token=session.access_token,
        refresh_token=session.refresh_token,
        token_type="bearer",
        expires_in=getattr(session, "expires_in", None),
        user=profile,
    )


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    summary="Request a password reset email",
)
async def forgot_password(payload: ForgotPasswordRequest) -> MessageResponse:
    """Trigger a Supabase password reset email without disclosing account existence."""
    try:
        anon_client = get_anon_client()
        anon_client.auth.reset_password_for_email(str(payload.email))
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except AuthError:
        # Intentionally return the generic message so accounts cannot be enumerated.
        pass

    return MessageResponse(
        message="If an account with that email exists, a password reset link has been sent."
    )


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    summary="Complete password reset using recovery token",
)
async def reset_password(payload: ResetPasswordRequest) -> MessageResponse:
    """Verify the recovery access token from the email link and set a new password."""
    try:
        anon_client = get_anon_client()
        user_response = anon_client.auth.get_user(payload.access_token)
        auth_user = getattr(user_response, "user", None)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired password reset token.",
        ) from exc

    if auth_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired password reset token.",
        )

    try:
        admin_client = get_admin_client()
        admin_client.auth.admin.update_user_by_id(
            str(auth_user.id),
            {"password": payload.new_password},
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to reset password.",
        ) from exc

    return MessageResponse(message="Password has been reset successfully.")

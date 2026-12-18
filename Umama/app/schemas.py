"""Pydantic schemas and role definitions for the User Management module."""

from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class Role(str, Enum):
    """Supported MetroForge user roles stored in `profiles.role`."""

    URBAN_PLANNER = "Urban Planner"
    ENGINEER = "Engineer"
    RESEARCHER = "Researcher"
    ADMIN = "Admin"
    PUBLIC_VIEWER = "Public Viewer"


class ProfileOut(BaseModel):
    """Public/authenticated representation of a row in `profiles`."""

    id: UUID
    full_name: str
    email: EmailStr
    role: Role
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MessageResponse(BaseModel):
    """Standard status message response."""

    message: str


class PermissionsResponse(BaseModel):
    """Authenticated user's role and resolved permission list."""

    role: Role
    permissions: list[str]


class SignUpRequest(BaseModel):
    """Payload for user registration (role defaults to Public Viewer via DB trigger)."""

    full_name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("full_name")
    @classmethod
    def strip_full_name(cls, value: str) -> str:
        """Trim surrounding whitespace and reject blank names."""
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Full name cannot be blank.")
        return trimmed


class LoginRequest(BaseModel):
    """Payload for email/password sign-in."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class TokenResponse(BaseModel):
    """Authentication token pair and optional user profile."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int | None = None
    user: ProfileOut | None = None


class RefreshRequest(BaseModel):
    """Payload for refreshing an access token."""

    refresh_token: str = Field(..., min_length=1)


class ForgotPasswordRequest(BaseModel):
    """Payload for requesting a password recovery email."""

    email: EmailStr


class ResetPasswordRequest(BaseModel):
    """Payload for resetting a password using a recovery access token."""

    access_token: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    """Payload for an authenticated user changing their own password."""

    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class UpdateProfileRequest(BaseModel):
    """Payload for an authenticated user updating only their `full_name`."""

    full_name: str = Field(..., min_length=1, max_length=120)

    @field_validator("full_name")
    @classmethod
    def strip_full_name(cls, value: str) -> str:
        """Trim surrounding whitespace and reject blank names."""
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Full name cannot be blank.")
        return trimmed


class RoleUpdateRequest(BaseModel):
    """Admin payload for changing a user's assigned role."""

    role: Role


class StatusUpdateRequest(BaseModel):
    """Admin payload for activating or deactivating a user account."""

    is_active: bool


class PaginatedProfilesResponse(BaseModel):
    """Paginated list of user profiles returned by admin listing endpoints."""

    items: list[ProfileOut]
    total: int
    page: int
    page_size: int

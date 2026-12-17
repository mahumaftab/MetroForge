"""Supabase client helpers for user-facing auth and admin operations."""

from typing import Any

from supabase import Client, ClientOptions, create_client

from app.config import get_settings

PROFILE_COLUMNS = "id, full_name, email, role, is_active, created_at"


def get_anon_client() -> Client:
    """Create a fresh Supabase client with the anon key for user-facing auth calls.

    A new client is created per call so auth sessions never leak between users.
    """
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_ANON_KEY must be set before calling Supabase."
        )
    options = ClientOptions(auto_refresh_token=False, persist_session=False)
    return create_client(
        settings.supabase_url,
        settings.supabase_anon_key,
        options=options,
    )


def get_admin_client() -> Client:
    """Create a Supabase client with the service-role key for admin operations only.

    Never expose or log the service-role key in responses or error messages.
    """
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for admin operations."
        )
    options = ClientOptions(auto_refresh_token=False, persist_session=False)
    return create_client(
        settings.supabase_url,
        settings.supabase_service_role_key,
        options=options,
    )


def fetch_profile_by_id(user_id: str) -> dict[str, Any] | None:
    """Fetch a single `profiles` row by user UUID using the admin client."""
    admin_client = get_admin_client()
    response = (
        admin_client.table("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", user_id)
        .maybe_single()
        .execute()
    )
    data = getattr(response, "data", None)
    return data if isinstance(data, dict) else None

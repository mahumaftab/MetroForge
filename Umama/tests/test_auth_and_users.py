"""Tests for /auth and /users endpoints using mocked Supabase clients."""

from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from supabase_auth.errors import AuthApiError

from app.main import app
from app.schemas import Role

USER_ID = "11111111-1111-1111-1111-111111111111"
CREATED_AT = datetime(2026, 1, 1, tzinfo=timezone.utc).isoformat()


def make_profile_row(
    *,
    role: str = Role.PUBLIC_VIEWER.value,
    is_active: bool = True,
    full_name: str = "Umama Khan",
) -> dict:
    """Build a sample `profiles` row dict."""
    return {
        "id": USER_ID,
        "full_name": full_name,
        "email": "umama@example.com",
        "role": role,
        "is_active": is_active,
        "created_at": CREATED_AT,
    }


@pytest.fixture
def client() -> TestClient:
    """Return a FastAPI TestClient."""
    return TestClient(app)


@pytest.fixture
def mock_supabase(monkeypatch: pytest.MonkeyPatch) -> dict[str, MagicMock]:
    """Mock anon/admin Supabase clients and profile fetcher across auth, users, and deps."""
    anon_client = MagicMock()
    admin_client = MagicMock()
    profile_store = {"row": make_profile_row()}

    def _fetch_profile(_user_id: str) -> dict | None:
        return profile_store["row"]

    for module_path in (
        "app.routers.auth.get_anon_client",
        "app.routers.users.get_anon_client",
        "app.dependencies.get_anon_client",
    ):
        monkeypatch.setattr(module_path, lambda: anon_client)

    for module_path in (
        "app.routers.auth.get_admin_client",
        "app.routers.users.get_admin_client",
    ):
        monkeypatch.setattr(module_path, lambda: admin_client)

    for module_path in (
        "app.routers.auth.fetch_profile_by_id",
        "app.dependencies.fetch_profile_by_id",
    ):
        monkeypatch.setattr(module_path, _fetch_profile)

    anon_client.auth.get_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id=USER_ID, email="umama@example.com")
    )

    return {
        "anon": anon_client,
        "admin": admin_client,
        "profile_store": profile_store,
    }


def test_health_and_docs(client: TestClient) -> None:
    """Health and Swagger docs endpoints return 200."""
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}

    docs = client.get("/docs")
    assert docs.status_code == 200


def test_signup_passes_full_name_and_ignores_role(
    client: TestClient,
    mock_supabase: dict,
) -> None:
    """Sign-up forwards full_name metadata only and enforces min 8-char password."""
    mock_supabase["anon"].auth.sign_up.return_value = SimpleNamespace(
        user=SimpleNamespace(id=USER_ID)
    )

    res = client.post(
        "/auth/signup",
        json={
            "email": "umama@example.com",
            "password": "Password123",
            "full_name": "  Umama Khan  ",
            "role": "Admin",
        },
    )
    assert res.status_code == 201
    assert "message" in res.json()

    called_payload = mock_supabase["anon"].auth.sign_up.call_args.args[0]
    assert called_payload["options"]["data"] == {"full_name": "Umama Khan"}
    assert "role" not in called_payload
    assert "role" not in called_payload["options"]["data"]


def test_signup_rejects_short_password(client: TestClient) -> None:
    """Sign-up validates password minimum length of 8."""
    res = client.post(
        "/auth/signup",
        json={
            "email": "umama@example.com",
            "password": "short",
            "full_name": "Umama Khan",
        },
    )
    assert res.status_code == 422


def test_login_success_and_deactivated_and_wrong_creds(
    client: TestClient,
    mock_supabase: dict,
) -> None:
    """Login returns tokens + profile, blocks deactivated accounts, and masks bad credentials."""
    mock_supabase["anon"].auth.sign_in_with_password.return_value = SimpleNamespace(
        session=SimpleNamespace(
            access_token="access-123",
            refresh_token="refresh-123",
            expires_in=3600,
        ),
        user=SimpleNamespace(id=USER_ID),
    )

    ok_res = client.post(
        "/auth/login",
        json={"email": "umama@example.com", "password": "Password123"},
    )
    assert ok_res.status_code == 200
    body = ok_res.json()
    assert body["access_token"] == "access-123"
    assert body["refresh_token"] == "refresh-123"
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == 3600
    assert body["user"]["role"] == "Public Viewer"

    # Deactivated account -> 403 with exact message
    mock_supabase["profile_store"]["row"] = make_profile_row(is_active=False)
    deactivated_res = client.post(
        "/auth/login",
        json={"email": "umama@example.com", "password": "Password123"},
    )
    assert deactivated_res.status_code == 403
    assert (
        deactivated_res.json()["detail"]
        == "Your account has been deactivated. Contact an administrator."
    )
    mock_supabase["admin"].auth.admin.sign_out.assert_called_with(jwt="access-123")

    # Wrong credentials -> 401 generic message
    mock_supabase["anon"].auth.sign_in_with_password.side_effect = AuthApiError(
        "Invalid login credentials", 400, None
    )
    bad_res = client.post(
        "/auth/login",
        json={"email": "umama@example.com", "password": "wrong"},
    )
    assert bad_res.status_code == 401
    assert bad_res.json()["detail"] == "Invalid email or password."


def test_logout_requires_bearer_and_signs_out(
    client: TestClient,
    mock_supabase: dict,
) -> None:
    """Logout invalidates the caller's session via Supabase admin sign_out."""
    assert client.post("/auth/logout").status_code == 401

    res = client.post(
        "/auth/logout",
        headers={"Authorization": "Bearer user-jwt-token"},
    )
    assert res.status_code == 200
    mock_supabase["admin"].auth.admin.sign_out.assert_called_with(
        jwt="user-jwt-token"
    )


def test_refresh_token(client: TestClient, mock_supabase: dict) -> None:
    """Refresh exchanges a refresh token for a new token pair."""
    mock_supabase["anon"].auth.refresh_session.return_value = SimpleNamespace(
        session=SimpleNamespace(
            access_token="new-access",
            refresh_token="new-refresh",
            expires_in=3600,
        ),
        user=SimpleNamespace(id=USER_ID),
    )

    res = client.post("/auth/refresh", json={"refresh_token": "old-refresh"})
    assert res.status_code == 200
    assert res.json()["access_token"] == "new-access"
    assert res.json()["refresh_token"] == "new-refresh"


def test_forgot_password_always_returns_same_message(
    client: TestClient,
    mock_supabase: dict,
) -> None:
    """Forgot-password returns identical response whether email exists or errors."""
    res_ok = client.post(
        "/auth/forgot-password",
        json={"email": "exists@example.com"},
    )
    assert res_ok.status_code == 200

    mock_supabase["anon"].auth.reset_password_for_email.side_effect = AuthApiError(
        "User not found", 404, None
    )
    res_missing = client.post(
        "/auth/forgot-password",
        json={"email": "missing@example.com"},
    )
    assert res_missing.status_code == 200
    assert res_missing.json() == res_ok.json()


def test_reset_password(client: TestClient, mock_supabase: dict) -> None:
    """Reset-password validates token and password length, then updates password."""
    short_res = client.post(
        "/auth/reset-password",
        json={"access_token": "recovery-jwt", "new_password": "short"},
    )
    assert short_res.status_code == 422

    res = client.post(
        "/auth/reset-password",
        json={"access_token": "recovery-jwt", "new_password": "NewPassword123"},
    )
    assert res.status_code == 200
    mock_supabase["admin"].auth.admin.update_user_by_id.assert_called_once_with(
        USER_ID,
        {"password": "NewPassword123"},
    )


def test_users_me_get_and_patch(
    client: TestClient,
    mock_supabase: dict,
) -> None:
    """GET /users/me returns profile; PATCH /users/me updates only full_name."""
    assert client.get("/users/me").status_code == 401

    get_res = client.get(
        "/users/me",
        headers={"Authorization": "Bearer valid-jwt"},
    )
    assert get_res.status_code == 200
    assert get_res.json()["role"] == "Public Viewer"

    updated_row = make_profile_row(full_name="Updated Name", role="Public Viewer")
    execute_mock = (
        mock_supabase["admin"]
        .table.return_value.update.return_value.eq.return_value.select.return_value.execute
    )
    execute_mock.return_value = SimpleNamespace(data=[updated_row])

    patch_res = client.patch(
        "/users/me",
        headers={"Authorization": "Bearer valid-jwt"},
        json={
            "full_name": "  Updated Name ",
            "role": "Admin",
            "is_active": False,
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["full_name"] == "Updated Name"
    assert patch_res.json()["role"] == "Public Viewer"
    mock_supabase["admin"].table.return_value.update.assert_called_once_with(
        {"full_name": "Updated Name"}
    )


def test_change_password_verifies_current_password(
    client: TestClient,
    mock_supabase: dict,
) -> None:
    """POST /users/me/change-password verifies current password before updating."""
    mock_supabase["anon"].auth.sign_in_with_password.side_effect = AuthApiError(
        "Invalid login credentials", 400, None
    )
    bad_res = client.post(
        "/users/me/change-password",
        headers={"Authorization": "Bearer valid-jwt"},
        json={
            "current_password": "wrong-password",
            "new_password": "NewPassword123",
        },
    )
    assert bad_res.status_code == 400
    assert bad_res.json()["detail"] == "Current password is incorrect."

    mock_supabase["anon"].auth.sign_in_with_password.side_effect = None
    mock_supabase["anon"].auth.sign_in_with_password.return_value = SimpleNamespace(
        session=SimpleNamespace(access_token="fresh-jwt")
    )
    ok_res = client.post(
        "/users/me/change-password",
        headers={"Authorization": "Bearer valid-jwt"},
        json={
            "current_password": "OldPassword123",
            "new_password": "NewPassword123",
        },
    )
    assert ok_res.status_code == 200
    mock_supabase["anon"].auth.update_user.assert_called_once_with(
        {"password": "NewPassword123"}
    )


def test_get_my_permissions(
    client: TestClient,
    mock_supabase: dict,
) -> None:
    """GET /users/me/permissions returns role and resolved permission list."""
    res_viewer = client.get(
        "/users/me/permissions",
        headers={"Authorization": "Bearer valid-jwt"},
    )
    assert res_viewer.status_code == 200
    assert res_viewer.json() == {
        "role": "Public Viewer",
        "permissions": ["viewPublicModels"],
    }

    mock_supabase["profile_store"]["row"] = make_profile_row(
        role=Role.URBAN_PLANNER.value
    )
    res_planner = client.get(
        "/users/me/permissions",
        headers={"Authorization": "Bearer valid-jwt"},
    )
    assert res_planner.status_code == 200
    assert res_planner.json()["role"] == "Urban Planner"
    assert set(res_planner.json()["permissions"]) == {
        "viewPublicModels",
        "runSimulations",
        "createScenarios",
        "editScenarios",
    }

"""Tests for /admin endpoints using mocked Supabase clients."""

from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schemas import Role

ADMIN_ID = "11111111-1111-1111-1111-111111111111"
TARGET_ID = "22222222-2222-2222-2222-222222222222"
MISSING_ID = "99999999-9999-9999-9999-999999999999"
CREATED_AT = datetime(2026, 1, 1, tzinfo=timezone.utc).isoformat()


def make_row(
    user_id: str,
    *,
    role: str = Role.PUBLIC_VIEWER.value,
    is_active: bool = True,
    full_name: str = "Target User",
    email: str = "target@example.com",
) -> dict:
    """Build a sample `profiles` row dictionary."""
    return {
        "id": user_id,
        "full_name": full_name,
        "email": email,
        "role": role,
        "is_active": is_active,
        "created_at": CREATED_AT,
    }


@pytest.fixture
def client() -> TestClient:
    """Return a FastAPI TestClient."""
    return TestClient(app)


@pytest.fixture
def mock_admin_env(monkeypatch: pytest.MonkeyPatch) -> dict:
    """Mock Supabase auth + profiles/audit DB calls for admin router tests."""
    anon_client = MagicMock()
    admin_client = MagicMock()

    profiles_by_id = {
        ADMIN_ID: make_row(
            ADMIN_ID,
            role=Role.ADMIN.value,
            full_name="Admin User",
            email="admin@example.com",
        ),
        TARGET_ID: make_row(TARGET_ID),
    }

    anon_client.auth.get_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id=ADMIN_ID)
    )

    monkeypatch.setattr("app.dependencies.get_anon_client", lambda: anon_client)
    monkeypatch.setattr(
        "app.dependencies.fetch_profile_by_id",
        lambda uid: profiles_by_id.get(uid),
    )
    monkeypatch.setattr(
        "app.routers.admin.fetch_profile_by_id",
        lambda uid: profiles_by_id.get(uid),
    )
    monkeypatch.setattr("app.routers.admin.get_admin_client", lambda: admin_client)

    return {
        "anon": anon_client,
        "admin": admin_client,
        "profiles": profiles_by_id,
    }


def test_non_admin_forbidden_on_admin_endpoints(
    client: TestClient,
    mock_admin_env: dict,
) -> None:
    """Non-admin roles receive 403 on all /admin routes."""
    mock_admin_env["profiles"][ADMIN_ID]["role"] = Role.URBAN_PLANNER.value

    res = client.get("/admin/users", headers={"Authorization": "Bearer jwt"})
    assert res.status_code == 403


def test_list_users_with_filters_and_pagination(
    client: TestClient,
    mock_admin_env: dict,
) -> None:
    """GET /admin/users applies search, role filter, and pagination range."""
    query = mock_admin_env["admin"].table.return_value.select.return_value
    query.or_.return_value = query
    query.eq.return_value = query
    query.order.return_value = query
    query.range.return_value = query
    query.execute.return_value = SimpleNamespace(
        data=[mock_admin_env["profiles"][TARGET_ID]],
        count=1,
    )

    res = client.get(
        "/admin/users?search=Target&role=Public+Viewer&page=2&page_size=10",
        headers={"Authorization": "Bearer jwt"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 1
    assert body["page"] == 2
    assert body["page_size"] == 10
    assert len(body["items"]) == 1
    assert body["items"][0]["id"] == TARGET_ID

    query.or_.assert_called_once_with("full_name.ilike.%Target%,email.ilike.%Target%")
    query.eq.assert_called_once_with("role", "Public Viewer")
    query.range.assert_called_once_with(10, 19)


def test_get_user_by_id_found_and_not_found(
    client: TestClient,
    mock_admin_env: dict,
) -> None:
    """GET /admin/users/{user_id} returns profile or 404."""
    ok_res = client.get(
        f"/admin/users/{TARGET_ID}",
        headers={"Authorization": "Bearer jwt"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["id"] == TARGET_ID

    missing_res = client.get(
        f"/admin/users/{MISSING_ID}",
        headers={"Authorization": "Bearer jwt"},
    )
    assert missing_res.status_code == 404


def test_update_user_role_success_self_blocked_and_404(
    client: TestClient,
    mock_admin_env: dict,
) -> None:
    """PATCH /admin/users/{user_id}/role updates role, logs audit, blocks self, 404s missing."""
    # Self-change blocked -> 400
    self_res = client.patch(
        f"/admin/users/{ADMIN_ID}/role",
        headers={"Authorization": "Bearer jwt"},
        json={"role": "Engineer"},
    )
    assert self_res.status_code == 400

    # Unknown user -> 404
    missing_res = client.patch(
        f"/admin/users/{MISSING_ID}/role",
        headers={"Authorization": "Bearer jwt"},
        json={"role": "Engineer"},
    )
    assert missing_res.status_code == 404

    # Valid update -> updates profiles + inserts admin_audit_log
    updated_row = make_row(TARGET_ID, role=Role.ENGINEER.value)
    profiles_table = MagicMock()
    audit_table = MagicMock()

    profiles_table.update.return_value.eq.return_value.select.return_value.execute.return_value = SimpleNamespace(
        data=[updated_row]
    )

    def table_router(name: str) -> MagicMock:
        return profiles_table if name == "profiles" else audit_table

    mock_admin_env["admin"].table.side_effect = table_router

    ok_res = client.patch(
        f"/admin/users/{TARGET_ID}/role",
        headers={"Authorization": "Bearer jwt"},
        json={"role": "Engineer"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["role"] == "Engineer"

    profiles_table.update.assert_called_once_with({"role": "Engineer"})
    audit_table.insert.assert_called_once_with(
        {
            "admin_id": ADMIN_ID,
            "target_user_id": TARGET_ID,
            "action": "role_change",
            "old_value": "Public Viewer",
            "new_value": "Engineer",
        }
    )


def test_update_user_status_bans_unbans_and_audits(
    client: TestClient,
    mock_admin_env: dict,
) -> None:
    """PATCH /admin/users/{user_id}/status bans/unbans in Auth, updates DB, and logs audit."""
    # Self-deactivation blocked -> 400
    self_res = client.patch(
        f"/admin/users/{ADMIN_ID}/status",
        headers={"Authorization": "Bearer jwt"},
        json={"is_active": False},
    )
    assert self_res.status_code == 400

    # Unknown user -> 404
    missing_res = client.patch(
        f"/admin/users/{MISSING_ID}/status",
        headers={"Authorization": "Bearer jwt"},
        json={"is_active": False},
    )
    assert missing_res.status_code == 404

    profiles_table = MagicMock()
    audit_table = MagicMock()

    def table_router(name: str) -> MagicMock:
        return profiles_table if name == "profiles" else audit_table

    mock_admin_env["admin"].table.side_effect = table_router

    # Deactivate -> ban_duration = 876000h
    profiles_table.update.return_value.eq.return_value.select.return_value.execute.return_value = SimpleNamespace(
        data=[make_row(TARGET_ID, is_active=False)]
    )
    deactivate_res = client.patch(
        f"/admin/users/{TARGET_ID}/status",
        headers={"Authorization": "Bearer jwt"},
        json={"is_active": False},
    )
    assert deactivate_res.status_code == 200
    assert deactivate_res.json()["is_active"] is False
    mock_admin_env["admin"].auth.admin.update_user_by_id.assert_called_with(
        TARGET_ID,
        {"ban_duration": "876000h"},
    )
    audit_table.insert.assert_called_with(
        {
            "admin_id": ADMIN_ID,
            "target_user_id": TARGET_ID,
            "action": "status_change",
            "old_value": "true",
            "new_value": "false",
        }
    )

    # Reactivate -> ban_duration = none
    mock_admin_env["profiles"][TARGET_ID]["is_active"] = False
    profiles_table.update.return_value.eq.return_value.select.return_value.execute.return_value = SimpleNamespace(
        data=[make_row(TARGET_ID, is_active=True)]
    )
    reactivate_res = client.patch(
        f"/admin/users/{TARGET_ID}/status",
        headers={"Authorization": "Bearer jwt"},
        json={"is_active": True},
    )
    assert reactivate_res.status_code == 200
    assert reactivate_res.json()["is_active"] is True
    mock_admin_env["admin"].auth.admin.update_user_by_id.assert_called_with(
        TARGET_ID,
        {"ban_duration": "none"},
    )
    audit_table.insert.assert_called_with(
        {
            "admin_id": ADMIN_ID,
            "target_user_id": TARGET_ID,
            "action": "status_change",
            "old_value": "false",
            "new_value": "true",
        }
    )

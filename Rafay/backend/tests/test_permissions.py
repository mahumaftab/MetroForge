"""Tests for `permissions.can`, `require_permission`, and `require_role`."""

from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import UUID

import pytest
from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.dependencies import get_current_user, require_permission, require_role
from app.permissions import PERMISSIONS, can
from app.schemas import ProfileOut, Role

EXPECTED_PERMISSION_MATRIX: dict[Role, set[str]] = {
    Role.PUBLIC_VIEWER: {
        "viewPublicModels",
    },
    Role.RESEARCHER: {
        "viewPublicModels",
        "runSimulations",
        "viewValidationResults",
    },
    Role.ENGINEER: {
        "viewPublicModels",
        "runSimulations",
        "editScenarios",
        "viewValidationResults",
    },
    Role.URBAN_PLANNER: {
        "viewPublicModels",
        "runSimulations",
        "createScenarios",
        "editScenarios",
    },
    Role.ADMIN: {
        "viewPublicModels",
        "runSimulations",
        "createScenarios",
        "editScenarios",
        "viewValidationResults",
        "manageUsers",
    },
}


def make_profile(role: Role, *, is_active: bool = True) -> ProfileOut:
    """Create a mock `ProfileOut` for dependency tests."""
    return ProfileOut(
        id=UUID("11111111-1111-1111-1111-111111111111"),
        full_name="Test User",
        email="test@example.com",
        role=role,
        is_active=is_active,
        created_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
    )


@pytest.mark.parametrize("role", list(Role))
@pytest.mark.parametrize("permission", list(PERMISSIONS.keys()))
def test_can_matrix_all_roles_and_permissions(role: Role, permission: str) -> None:
    """Verify `can()` matches the expected matrix across all 5 roles and 6 permissions."""
    expected = permission in EXPECTED_PERMISSION_MATRIX[role]
    assert can(role, permission) is expected
    assert can(role.value, permission) is expected


def test_can_edge_cases() -> None:
    """Verify `can()` safely rejects None, invalid roles, and unknown permissions."""
    assert can(None, "viewPublicModels") is False
    assert can("SuperUser", "viewPublicModels") is False
    assert can(Role.ADMIN, "nonExistentPermission") is False


@pytest.mark.anyio
async def test_require_permission_dependency_allows_and_denies() -> None:
    """Verify `require_permission` returns the user when permitted and raises 403 otherwise."""
    check_create = require_permission("createScenarios")

    planner = make_profile(Role.URBAN_PLANNER)
    result = await check_create(current_user=planner)
    assert result == planner

    researcher = make_profile(Role.RESEARCHER)
    with pytest.raises(HTTPException) as exc_info:
        await check_create(current_user=researcher)
    assert exc_info.value.status_code == 403
    assert "createScenarios" in exc_info.value.detail


@pytest.mark.anyio
async def test_require_role_dependency_allows_and_denies() -> None:
    """Verify `require_role` permits listed roles and raises 403 for others."""
    check_engineering = require_role(Role.ENGINEER, Role.ADMIN)

    engineer = make_profile(Role.ENGINEER)
    assert await check_engineering(current_user=engineer) == engineer

    admin = make_profile(Role.ADMIN)
    assert await check_engineering(current_user=admin) == admin

    viewer = make_profile(Role.PUBLIC_VIEWER)
    with pytest.raises(HTTPException) as exc_info:
        await check_engineering(current_user=viewer)
    assert exc_info.value.status_code == 403


def test_dependencies_in_fastapi_routes_with_mocked_supabase(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify `require_permission` and `require_role` end-to-end via mocked Supabase."""
    test_app = FastAPI()

    @test_app.get("/sim")
    async def sim_route(
        user: ProfileOut = Depends(require_permission("runSimulations")),
    ) -> dict[str, str]:
        return {"role": user.role.value}

    @test_app.get("/admin-only")
    async def admin_route(
        user: ProfileOut = Depends(require_role(Role.ADMIN)),
    ) -> dict[str, str]:
        return {"role": user.role.value}

    anon_client = MagicMock()
    anon_client.auth.get_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id="11111111-1111-1111-1111-111111111111")
    )
    monkeypatch.setattr("app.dependencies.get_anon_client", lambda: anon_client)

    profile_state = {
        "row": {
            "id": "11111111-1111-1111-1111-111111111111",
            "full_name": "Test Researcher",
            "email": "researcher@example.com",
            "role": Role.RESEARCHER.value,
            "is_active": True,
            "created_at": "2026-01-01T00:00:00+00:00",
        }
    }
    monkeypatch.setattr(
        "app.dependencies.fetch_profile_by_id",
        lambda _uid: profile_state["row"],
    )

    client = TestClient(test_app)

    # Researcher can run simulations, cannot access Admin-only route
    assert client.get("/sim", headers={"Authorization": "Bearer tok"}).status_code == 200
    assert client.get("/admin-only", headers={"Authorization": "Bearer tok"}).status_code == 403

    # Deactivated user gets 403 from get_current_user before reaching permission checks
    profile_state["row"]["is_active"] = False
    assert client.get("/sim", headers={"Authorization": "Bearer tok"}).status_code == 403

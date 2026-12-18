"""Centralized role-based permission definitions for MetroForge."""

from app.schemas import Role

PERMISSIONS: dict[str, set[Role]] = {
    # Allows viewing published/public metro models (granted to every role).
    "viewPublicModels": {
        Role.URBAN_PLANNER,
        Role.ENGINEER,
        Role.RESEARCHER,
        Role.ADMIN,
        Role.PUBLIC_VIEWER,
    },
    # Allows executing transit/urban simulations on models and scenarios.
    "runSimulations": {
        Role.URBAN_PLANNER,
        Role.ENGINEER,
        Role.RESEARCHER,
        Role.ADMIN,
    },
    # Allows creating new planning scenarios from baseline models.
    "createScenarios": {
        Role.URBAN_PLANNER,
        Role.ADMIN,
    },
    # Allows modifying existing scenario parameters and configurations.
    "editScenarios": {
        Role.URBAN_PLANNER,
        Role.ENGINEER,
        Role.ADMIN,
    },
    # Allows viewing model validation metrics, benchmarks, and audit results.
    "viewValidationResults": {
        Role.RESEARCHER,
        Role.ENGINEER,
        Role.ADMIN,
    },
    # Allows listing users, changing roles, and activating/deactivating accounts.
    "manageUsers": {
        Role.ADMIN,
    },
}


def can(role: Role | str | None, permission: str) -> bool:
    """Return True if the given role is granted the named permission."""
    if role is None:
        return False
    try:
        resolved_role = role if isinstance(role, Role) else Role(role)
    except ValueError:
        return False
    allowed_roles = PERMISSIONS.get(permission)
    if not allowed_roles:
        return False
    return resolved_role in allowed_roles

// Shared auth/RBAC types mirroring the Umama FastAPI backend (app/schemas.py).

export type Role =
  | "Urban Planner"
  | "Engineer"
  | "Researcher"
  | "Admin"
  | "Public Viewer";

export const ROLES: Role[] = [
  "Urban Planner",
  "Engineer",
  "Researcher",
  "Admin",
  "Public Viewer",
];

export type Permission =
  | "viewPublicModels"
  | "runSimulations"
  | "createScenarios"
  | "editScenarios"
  | "viewValidationResults"
  | "manageUsers";

// Human-readable labels for the permission keys, used in the UI.
export const PERMISSION_LABELS: Record<Permission, string> = {
  viewPublicModels: "View public models",
  runSimulations: "Run simulations",
  createScenarios: "Create scenarios",
  editScenarios: "Edit scenarios",
  viewValidationResults: "View validation results",
  manageUsers: "Manage users",
};

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number | null;
  user: Profile | null;
}

export interface PermissionsResponse {
  role: Role;
  permissions: Permission[];
}

export interface PaginatedProfiles {
  items: Profile[];
  total: number;
  page: number;
  page_size: number;
}

export interface MessageResponse {
  message: string;
}

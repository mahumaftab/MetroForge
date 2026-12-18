// API client for the MetroForge User Management backend (Umama / FastAPI).
// Owns token persistence and transparent access-token refresh on 401.

import type {
  MessageResponse,
  PaginatedProfiles,
  PermissionsResponse,
  Profile,
  Role,
  TokenResponse,
} from "../auth/types";

const BASE = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");
const STORAGE_KEY = "metroforge-auth";

interface Tokens {
  access_token: string;
  refresh_token: string;
}

function loadTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Tokens>;
    if (parsed.access_token && parsed.refresh_token) {
      return { access_token: parsed.access_token, refresh_token: parsed.refresh_token };
    }
    return null;
  } catch {
    return null;
  }
}

let tokens: Tokens | null = loadTokens();

function saveTokens(next: Tokens | null): void {
  tokens = next;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable — tokens still held in memory for this session */
  }
}

export function hasStoredSession(): boolean {
  return tokens !== null;
}

export function clearTokens(): void {
  saveTokens(null);
}

/** Error carrying the HTTP status. status === 0 means the server was unreachable. */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

function extractDetail(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const detail = (data as Record<string, unknown>).detail ?? (data as Record<string, unknown>).message;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const msgs = detail
        .map((entry) =>
          entry && typeof entry === "object" && "msg" in entry
            ? String((entry as Record<string, unknown>).msg)
            : String(entry),
        )
        .filter(Boolean);
      if (msgs.length) return msgs.join("; ");
    }
  }
  return fallback;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

async function raw<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options;
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Cannot reach the MetroForge server. Is the backend running?");
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, extractDetail(data, res.statusText || "Request failed."));
  }
  return data as T;
}

async function tryRefresh(): Promise<boolean> {
  if (!tokens?.refresh_token) return false;
  try {
    const data = await raw<TokenResponse>("/auth/refresh", {
      method: "POST",
      body: { refresh_token: tokens.refresh_token },
    });
    saveTokens({ access_token: data.access_token, refresh_token: data.refresh_token });
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

// Authenticated request; on a 401 it refreshes the token once and retries.
async function authed<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!tokens) throw new ApiError(401, "You are not signed in.");
  try {
    return await raw<T>(path, { ...options, token: tokens.access_token });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && (await tryRefresh()) && tokens) {
      return await raw<T>(path, { ...options, token: tokens.access_token });
    }
    throw err;
  }
}

function qs(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

export const api = {
  health: () => raw<{ status: string }>("/health"),

  // --- Authentication ---
  signup: (full_name: string, email: string, password: string) =>
    raw<MessageResponse>("/auth/signup", { method: "POST", body: { full_name, email, password } }),

  login: async (email: string, password: string) => {
    const data = await raw<TokenResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    saveTokens({ access_token: data.access_token, refresh_token: data.refresh_token });
    return data;
  },

  logout: async () => {
    try {
      await authed<MessageResponse>("/auth/logout", { method: "POST" });
    } finally {
      clearTokens();
    }
  },

  forgotPassword: (email: string) =>
    raw<MessageResponse>("/auth/forgot-password", { method: "POST", body: { email } }),

  // --- Current user ---
  me: () => authed<Profile>("/users/me"),

  updateName: (full_name: string) =>
    authed<Profile>("/users/me", { method: "PATCH", body: { full_name } }),

  changePassword: (current_password: string, new_password: string) =>
    authed<MessageResponse>("/users/me/change-password", {
      method: "POST",
      body: { current_password, new_password },
    }),

  permissions: () => authed<PermissionsResponse>("/users/me/permissions"),

  // --- Admin (requires manageUsers) ---
  adminListUsers: (params: { search?: string; role?: Role; page?: number; page_size?: number }) =>
    authed<PaginatedProfiles>(`/admin/users${qs(params)}`),

  adminSetRole: (userId: string, role: Role) =>
    authed<Profile>(`/admin/users/${userId}/role`, { method: "PATCH", body: { role } }),

  adminSetStatus: (userId: string, is_active: boolean) =>
    authed<Profile>(`/admin/users/${userId}/status`, { method: "PATCH", body: { is_active } }),
};

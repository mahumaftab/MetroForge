import { create } from "zustand";
import { api, clearTokens, hasStoredSession } from "../lib/api";
import type { Permission, Profile } from "../auth/types";

type AuthStatus = "loading" | "authenticated" | "anonymous";

interface AuthState {
  status: AuthStatus;
  user: Profile | null;
  permissions: Permission[];

  /** Restore a persisted session on app start (validates the stored token). */
  init: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  /** Register an account. Returns the backend's status message. */
  signup: (fullName: string, email: string, password: string) => Promise<string>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  updateName: (fullName: string) => Promise<void>;
  /** Change password. Returns the backend's status message. */
  changePassword: (current: string, next: string) => Promise<string>;
  refreshProfile: () => Promise<void>;
  /** True if the signed-in user's role grants the permission. */
  can: (permission: Permission) => boolean;
}

export const useAuth = create<AuthState>((set, get) => ({
  status: "loading",
  user: null,
  permissions: [],

  init: async () => {
    if (!hasStoredSession()) {
      set({ status: "anonymous", user: null, permissions: [] });
      return;
    }
    try {
      const [user, perms] = await Promise.all([api.me(), api.permissions()]);
      set({ status: "authenticated", user, permissions: perms.permissions });
    } catch {
      clearTokens();
      set({ status: "anonymous", user: null, permissions: [] });
    }
  },

  login: async (email, password) => {
    const data = await api.login(email, password);
    const user = data.user ?? (await api.me());
    const perms = await api.permissions();
    set({ status: "authenticated", user, permissions: perms.permissions });
  },

  signup: async (fullName, email, password) => {
    const res = await api.signup(fullName, email, password);
    return res.message;
  },

  logout: async () => {
    try {
      await api.logout();
    } finally {
      set({ status: "anonymous", user: null, permissions: [] });
    }
  },

  forgotPassword: async (email) => {
    const res = await api.forgotPassword(email);
    return res.message;
  },

  updateName: async (fullName) => {
    const user = await api.updateName(fullName);
    set({ user });
  },

  changePassword: async (current, next) => {
    const res = await api.changePassword(current, next);
    return res.message;
  },

  refreshProfile: async () => {
    const [user, perms] = await Promise.all([api.me(), api.permissions()]);
    set({ user, permissions: perms.permissions });
  },

  can: (permission) => get().permissions.includes(permission),
}));

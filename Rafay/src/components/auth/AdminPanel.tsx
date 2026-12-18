import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../store/useAuth";
import { api, ApiError } from "../../lib/api";
import { ROLES } from "../../auth/types";
import type { Profile, Role } from "../../auth/types";
import "./auth.css";

const PAGE_SIZE = 10;

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}

export function AdminPanel({ onClose }: { onClose: () => void }) {
  const currentUser = useAuth((s) => s.user);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "">("");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<Profile[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.adminListUsers({
        search: search.trim() || undefined,
        role: roleFilter || undefined,
        page,
        page_size: PAGE_SIZE,
      });
      setUsers(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(errorMessage(err));
      setUsers([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, page]);

  // Debounce so typing in the search box doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  // Reset to the first page whenever the filters change.
  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  const changeRole = async (user: Profile, role: Role) => {
    if (role === user.role) return;
    setRowBusy(user.id);
    setError(null);
    try {
      const updated = await api.adminSetRole(user.id, role);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRowBusy(null);
    }
  };

  const toggleStatus = async (user: Profile) => {
    setRowBusy(user.id);
    setError(null);
    try {
      const updated = await api.adminSetStatus(user.id, !user.is_active);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRowBusy(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div
        className="auth-modal wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="auth-head">
          <div>
            <span className="modal-label">ADMIN</span>
            <h2 id="admin-title">User management</h2>
          </div>
          <button className="auth-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="admin-toolbar">
          <input
            className="auth-input search"
            type="search"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="auth-input"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as Role | "")}
            aria-label="Filter by role"
          >
            <option value="">All roles</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        {error && <div className="auth-msg error">{error}</div>}

        <div className="admin-table">
          <div className="admin-row head">
            <span>User</span>
            <span>Role</span>
            <span className="admin-col-status">Status</span>
            <span />
          </div>

          {loading ? (
            <div className="admin-empty">Loading users…</div>
          ) : users.length === 0 ? (
            <div className="admin-empty">No users match your filters.</div>
          ) : (
            users.map((user) => {
              const isSelf = currentUser?.id === user.id;
              const busy = rowBusy === user.id;
              return (
                <div className="admin-row body" key={user.id}>
                  <div style={{ minWidth: 0 }}>
                    <div className="admin-user-name">
                      {user.full_name} {isSelf && <span className="admin-self">(you)</span>}
                    </div>
                    <div className="admin-user-email">{user.email}</div>
                  </div>

                  <div>
                    <select
                      className="auth-input"
                      value={user.role}
                      disabled={busy || isSelf}
                      title={isSelf ? "You cannot change your own role" : "Change role"}
                      onChange={(e) => changeRole(user, e.target.value as Role)}
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-col-status">
                    <span className="admin-status">
                      <span className={`admin-dot ${user.is_active ? "on" : "off"}`} />
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="admin-actions">
                    <button
                      className="btn btn-ghost"
                      disabled={busy || isSelf}
                      title={isSelf ? "You cannot change your own status" : undefined}
                      onClick={() => toggleStatus(user)}
                    >
                      {user.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="admin-pager">
          <span>
            {total} user{total === 1 ? "" : "s"} · page {page} of {totalPages}
          </span>
          <div className="admin-pager-btns">
            <button
              className="btn btn-ghost"
              disabled={loading || page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Prev
            </button>
            <button
              className="btn btn-ghost"
              disabled={loading || page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

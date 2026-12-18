import { useState, type FormEvent } from "react";
import { useAuth } from "../../store/useAuth";
import { ApiError } from "../../lib/api";
import { PERMISSION_LABELS } from "../../auth/types";
import "./auth.css";

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}

export function AccountModal({ onClose }: { onClose: () => void }) {
  const user = useAuth((s) => s.user);
  const permissions = useAuth((s) => s.permissions);
  const updateName = useAuth((s) => s.updateName);
  const changePassword = useAuth((s) => s.changePassword);

  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [nameBusy, setNameBusy] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  if (!user) return null;

  const joined = new Date(user.created_at);
  const joinedLabel = Number.isNaN(joined.getTime())
    ? user.created_at
    : joined.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

  const submitName = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = fullName.trim();
    if (nameBusy || !trimmed || trimmed === user.full_name) return;
    setNameBusy(true);
    setNameMsg(null);
    try {
      await updateName(trimmed);
      setNameMsg({ kind: "success", text: "Name updated." });
    } catch (err) {
      setNameMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setNameBusy(false);
    }
  };

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (pwBusy) return;
    setPwBusy(true);
    setPwMsg(null);
    try {
      const message = await changePassword(currentPassword, newPassword);
      setPwMsg({ kind: "success", text: message });
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPwMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="auth-head">
          <div>
            <span className="modal-label">ACCOUNT</span>
            <h2 id="account-title">{user.full_name}</h2>
          </div>
          <button className="auth-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="account-readonly">
          <span className="k">Email</span>
          <span className="v">{user.email}</span>
        </div>
        <div className="account-readonly">
          <span className="k">Role</span>
          <span className="v">
            <span className="role-badge">{user.role}</span>
          </span>
        </div>
        <div className="account-readonly">
          <span className="k">Member since</span>
          <span className="v">{joinedLabel}</span>
        </div>

        <div className="account-section">
          <h3>Your permissions</h3>
          {permissions.length ? (
            <div className="perm-list">
              {permissions.map((perm) => (
                <span className="perm-chip" key={perm}>
                  {PERMISSION_LABELS[perm] ?? perm}
                </span>
              ))}
            </div>
          ) : (
            <p className="auth-footnote" style={{ margin: 0 }}>
              No permissions resolved for this role.
            </p>
          )}
        </div>

        <div className="account-section">
          <h3>Display name</h3>
          <form className="auth-form" onSubmit={submitName}>
            <div className="auth-field">
              <input
                className="auth-input"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={120}
                disabled={nameBusy}
              />
            </div>
            {nameMsg && <div className={`auth-msg ${nameMsg.kind}`}>{nameMsg.text}</div>}
            <button
              type="submit"
              className="btn btn-ghost btn-block"
              disabled={nameBusy || !fullName.trim() || fullName.trim() === user.full_name}
            >
              {nameBusy ? "Saving…" : "Save name"}
            </button>
          </form>
        </div>

        <div className="account-section">
          <h3>Change password</h3>
          <form className="auth-form" onSubmit={submitPassword}>
            <div className="auth-field">
              <label htmlFor="acc-current">Current password</label>
              <input
                id="acc-current"
                className="auth-input"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                disabled={pwBusy}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="acc-new">New password</label>
              <input
                id="acc-new"
                className="auth-input"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                disabled={pwBusy}
              />
            </div>
            {pwMsg && <div className={`auth-msg ${pwMsg.kind}`}>{pwMsg.text}</div>}
            <button type="submit" className="btn btn-ghost btn-block" disabled={pwBusy}>
              {pwBusy ? "Updating…" : "Update password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

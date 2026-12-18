import { useState, type FormEvent } from "react";
import { useAuth } from "../../store/useAuth";
import { ApiError } from "../../lib/api";
import "./auth.css";

type Tab = "login" | "signup" | "forgot";

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}

export function AuthModal({ onClose }: { onClose: () => void }) {
  const login = useAuth((s) => s.login);
  const signup = useAuth((s) => s.signup);
  const forgotPassword = useAuth((s) => s.forgotPassword);

  const [tab, setTab] = useState<Tab>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const switchTab = (next: Tab) => {
    setTab(next);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      if (tab === "login") {
        await login(email.trim(), password);
        onClose();
        return;
      }
      if (tab === "signup") {
        const message = await signup(fullName.trim(), email.trim(), password);
        setSuccess(message);
        setPassword("");
        setTab("login");
        return;
      }
      const message = await forgotPassword(email.trim());
      setSuccess(message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="auth-head">
          <div>
            <span className="modal-label">METROFORGE</span>
            <h2 id="auth-title">
              {tab === "login" ? "Sign in" : tab === "signup" ? "Create account" : "Reset password"}
            </h2>
          </div>
          <button className="auth-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        {tab !== "forgot" && (
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab${tab === "login" ? " active" : ""}`}
              onClick={() => switchTab("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              className={`auth-tab${tab === "signup" ? " active" : ""}`}
              onClick={() => switchTab("signup")}
            >
              Create account
            </button>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {tab === "signup" && (
            <div className="auth-field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                className="auth-input"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                disabled={busy}
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              className="auth-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={busy}
            />
          </div>

          {tab !== "forgot" && (
            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                className="auth-input"
                type="password"
                autoComplete={tab === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={tab === "signup" ? 8 : undefined}
                disabled={busy}
              />
            </div>
          )}

          {error && <div className="auth-msg error">{error}</div>}
          {success && <div className="auth-msg success">{success}</div>}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy
              ? "Please wait…"
              : tab === "login"
                ? "Sign in"
                : tab === "signup"
                  ? "Create account"
                  : "Send reset link"}
          </button>

          {tab === "login" && (
            <button type="button" className="auth-link" onClick={() => switchTab("forgot")}>
              Forgot your password?
            </button>
          )}
          {tab === "forgot" && (
            <button type="button" className="auth-link" onClick={() => switchTab("login")}>
              ← Back to sign in
            </button>
          )}
        </form>

        {tab === "signup" && (
          <p className="auth-footnote">
            New accounts start as <strong>Public Viewer</strong>. An administrator can grant a
            different role later.
          </p>
        )}
      </div>
    </div>
  );
}

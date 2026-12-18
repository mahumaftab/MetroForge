import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../store/useAuth";
import { AuthModal } from "./AuthModal";
import { AccountModal } from "./AccountModal";
import { AdminPanel } from "./AdminPanel";
import "./auth.css";

type Overlay = "auth" | "account" | "admin" | null;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] + parts[parts.length - 1][0]).slice(0, 2);
}

export function AccountControl() {
  const status = useAuth((s) => s.status);
  const user = useAuth((s) => s.user);
  const canManageUsers = useAuth((s) => s.can("manageUsers"));
  const logout = useAuth((s) => s.logout);

  const [overlay, setOverlay] = useState<Overlay>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const close = () => setOverlay(null);

  const open = (next: Overlay) => {
    setMenuOpen(false);
    setOverlay(next);
  };

  return (
    <div className="account-control">
      {status === "loading" && (
        <button className="btn btn-ghost btn-block" disabled>
          Checking session…
        </button>
      )}

      {status === "anonymous" && (
        <button className="btn btn-primary btn-block" onClick={() => setOverlay("auth")}>
          Sign in
        </button>
      )}

      {status === "authenticated" && user && (
        <div className="account-card" ref={cardRef}>
          <button
            className="account-trigger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="account-avatar">{initials(user.full_name)}</span>
            <span className="account-meta">
              <span className="account-name">{user.full_name}</span>
              <span className="account-role">{user.role}</span>
            </span>
            <span className="account-caret">{menuOpen ? "▲" : "▼"}</span>
          </button>

          {menuOpen && (
            <div className="account-menu" role="menu">
              <button className="account-menu-item" role="menuitem" onClick={() => open("account")}>
                ⚙ Account settings
              </button>
              {canManageUsers && (
                <button className="account-menu-item" role="menuitem" onClick={() => open("admin")}>
                  👥 User management
                </button>
              )}
              <div className="account-menu-sep" />
              <button
                className="account-menu-item danger"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  void logout();
                }}
              >
                ⎋ Sign out
              </button>
            </div>
          )}
        </div>
      )}

      {overlay === "auth" && <AuthModal onClose={close} />}
      {overlay === "account" && <AccountModal onClose={close} />}
      {overlay === "admin" && <AdminPanel onClose={close} />}
    </div>
  );
}

import { useEffect } from "react";
import { Dashboard } from "./ui/Dashboard";
import { useStore } from "./store/useStore";
import { useAuth } from "./store/useAuth";
import { DEFAULT_PRESET } from "./config/presets";

export default function App() {
  const loadArea = useStore((s) => s.loadArea);
  const status = useStore((s) => s.status);
  const initAuth = useAuth((s) => s.init);

  useEffect(() => {
    if (status === "idle") {
      loadArea(DEFAULT_PRESET.center, DEFAULT_PRESET.radius, DEFAULT_PRESET.name);
    }

  }, []);

  // Restore any persisted sign-in session (non-blocking; the app works signed out).
  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  return <Dashboard />;
}

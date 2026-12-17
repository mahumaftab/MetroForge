import { useEffect } from "react";
import { Dashboard } from "./ui/Dashboard";
import { useStore } from "./store/useStore";
import { DEFAULT_PRESET } from "./config/presets";

export default function App() {
  const loadArea = useStore((s) => s.loadArea);
  const status = useStore((s) => s.status);

  useEffect(() => {
    if (status === "idle") {
      loadArea(DEFAULT_PRESET.center, DEFAULT_PRESET.radius, DEFAULT_PRESET.name);
    }

  }, []);

  return <Dashboard />;
}

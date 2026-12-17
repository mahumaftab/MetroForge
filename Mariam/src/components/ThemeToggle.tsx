import { useState, useEffect } from "react";
import "./ThemeToggle.css";

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    return document.documentElement.getAttribute("data-theme") !== "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      isDark ? "dark" : "light"
    );
  }, [isDark]);

  return (
    <button
      className="theme-toggle"
      onClick={() => setIsDark((previous) => !previous)}
    >
      {isDark ? "☀ Light Mode" : "☾ Dark Mode"}
    </button>
  );
}

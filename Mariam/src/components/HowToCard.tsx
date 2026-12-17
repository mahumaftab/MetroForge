import { useState } from "react";
import "./HowToCard.css";

export default function HowToCard() {
  const [visible, setVisible] = useState(() => {
    return localStorage.getItem("metroforge-intro-seen") !== "true";
  });

  const handleClose = () => {
    localStorage.setItem("metroforge-intro-seen", "true");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="howto-overlay">
      <div className="howto-card">
        <span className="howto-label">WELCOME TO METROFORGE</span>

        <h2>Let's explore your city!</h2>

        <p>
          MetroForge helps you explore and understand
          interactive city environments.
        </p>

        <h3>Getting started</h3>

        <ul>
          <li>Explore the interactive city.</li>
          <li>Select tools to explore different city features.</li>
          <li>Navigate around the map using your mouse.</li>
        </ul>

        <h3>Basic navigation</h3>

        <ul>
          <li><strong>Orbit:</strong> Left-click + drag</li>
          <li><strong>Pan:</strong> Right-click + drag</li>
          <li><strong>Zoom:</strong> Mouse scroll</li>
        </ul>

        <button onClick={handleClose}>
          Got it! Let's explore
        </button>
      </div>
    </div>
  );
}

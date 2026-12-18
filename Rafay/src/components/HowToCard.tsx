import { useState } from "react";
import "./HowToCard.css";

const STORAGE_KEY = "metroforge-intro-seen";

export function HowToCard() {
  const [visible, setVisible] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== "true";
    } catch {
      return true;
    }
  });

  const handleClose = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      /* storage unavailable — dismiss for this session only */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="howto-overlay">
      <div className="howto-card">
        <span className="howto-label">WELCOME TO METROFORGE</span>

        <h2>Let's explore your city</h2>

        <p>
          MetroForge helps you explore and understand interactive, map-based city environments
          in 3D.
        </p>

        <h3>Getting started</h3>
        <ul>
          <li>The city loads automatically from live OpenStreetMap data.</li>
          <li>Switch tools in the sidebar to explore different features.</li>
          <li>Navigate the 3D view using your mouse.</li>
        </ul>

        <h3>Basic navigation</h3>
        <ul>
          <li>
            <strong>Orbit:</strong> Left-click + drag
          </li>
          <li>
            <strong>Pan:</strong> Right-click + drag
          </li>
          <li>
            <strong>Zoom:</strong> Mouse scroll
          </li>
        </ul>

        <button onClick={handleClose}>Got it — let's explore</button>
      </div>
    </div>
  );
}

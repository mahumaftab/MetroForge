import { useState } from "react";
import { MODULES } from "../config/modules";
import { ControlsList } from "./ControlsList";
import { Credits } from "./Credits";
import "./HelpModal.css";

// Short descriptions for the tools that currently ship in the app.
// Falls back to the module's SRS reference for anything not listed here.
const DESCRIPTIONS: Record<string, string> = {
  explore: "Explore and inspect the interactive 3D city built from live OpenStreetMap data.",
  sun: "Visualise sunlight direction and building shadows across the day and the year.",
};

export function HelpModal() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button className="btn btn-ghost" onClick={() => setIsOpen(true)}>
        ? Help & About
      </button>

      {isOpen && (
        <div className="modal-overlay" onClick={() => setIsOpen(false)}>
          <div
            className="help-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="modal-label">METROFORGE</span>
                <h2 id="help-title">Help & About</h2>
              </div>

              <button
                className="close-button"
                onClick={() => setIsOpen(false)}
                aria-label="Close help"
              >
                ×
              </button>
            </div>

            <p className="about-description">
              MetroForge is an interactive city-scale digital twin platform that uses real-world
              OpenStreetMap data to explore and understand urban environments.
            </p>

            <h3 className="section-heading">Available tools</h3>

            <div className="tools-grid">
              {MODULES.map((module) => (
                <div className="tool-item" key={module.id}>
                  <h4>
                    <span className="tool-icon">{module.icon}</span> {module.label}
                  </h4>
                  <p>{DESCRIPTIONS[module.id] ?? `Reference ${module.srs}.`}</p>
                </div>
              ))}
            </div>

            <ControlsList />

            <Credits />
          </div>
        </div>
      )}
    </>
  );
}

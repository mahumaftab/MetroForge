import { useState } from "react";
import "./HelpModal.css";

const tools = [
  {
    name: "Explore",
    description: "Explore and inspect the interactive 3D city."
  },
  {
    name: "Sun & Shadow",
    description: "Visualize sunlight and building shadows."
  },
  {
    name: "Flood",
    description: "Explore flood risks and water conditions."
  },
  {
    name: "Pedestrians",
    description: "Explore pedestrian movement and crowd density."
  },
  {
    name: "Traffic",
    description: "Visualize vehicle movement and road congestion."
  },
  {
    name: "Evacuation",
    description: "Explore evacuation routes and bottlenecks."
  },
  {
    name: "Scenarios",
    description: "Create and compare different city scenarios."
  },
  {
    name: "Validation",
    description: "Compare simulation results with reference data."
  }
];

export default function HelpModal() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        className="help-button"
        onClick={() => setIsOpen(true)}
      >
        ? Help & About
      </button>

      {isOpen && (
        <div
          className="modal-overlay"
          onClick={() => setIsOpen(false)}
        >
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
              MetroForge is an interactive city-scale digital
              twin platform that uses real-world map data to
              explore and understand urban environments.
            </p>

            <h3 className="section-heading">Explore the tools</h3>

            <div className="tools-grid">
              {tools.map((tool) => (
                <div className="tool-item" key={tool.name}>
                  <h4>{tool.name}</h4>
                  <p>{tool.description}</p>
                </div>
              ))}
            </div>

            <div className="modal-footer">
              <span>MetroForge</span>
              <span>© OpenStreetMap contributors</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

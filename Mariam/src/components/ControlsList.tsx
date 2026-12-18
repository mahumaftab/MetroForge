import "./ControlsList.css";

const controls = [
  {
    icon: "🖱️",
    action: "Orbit",
    description: "Rotate and view the city from different angles.",
    shortcut: "Left-click + Drag"
  },
  {
    icon: "✋",
    action: "Pan",
    description: "Move the camera around the city.",
    shortcut: "Right-click + Drag"
  },
  {
    icon: "🔍",
    action: "Zoom",
    description: "Move closer to or farther away from the city.",
    shortcut: "Mouse Scroll"
  }
];

export default function ControlsList() {
  return (
    <section className="controls-section">
      <div className="controls-heading">
        <span className="controls-label">NAVIGATION GUIDE</span>
        <h2>Camera Controls</h2>
        <p>Use your mouse to explore the MetroForge city.</p>
      </div>

      <div className="controls-grid">
        {controls.map((control) => (
          <div className="control-card" key={control.action}>
            <span className="control-icon">{control.icon}</span>

            <h3>{control.action}</h3>

            <p>{control.description}</p>

            <span className="control-shortcut">
              {control.shortcut}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

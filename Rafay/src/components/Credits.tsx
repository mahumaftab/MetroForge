import "./Credits.css";

export function Credits() {
  return (
    <footer className="credits-footer">
      <div className="credits-content">
        <div>
          <h3>MetroForge</h3>
          <p>City-Scale Digital Twin Platform</p>
        </div>

        <div className="credits-attribution">
          <span>Map data attribution</span>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
          >
            © OpenStreetMap contributors
          </a>
        </div>
      </div>

      <div className="credits-bottom">
        <span>Built with React, TypeScript & three.js</span>
        <span>MetroForge Project</span>
      </div>
    </footer>
  );
}

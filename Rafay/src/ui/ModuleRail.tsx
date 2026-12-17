import { useStore } from "../store/useStore";
import { MODULES } from "../config/modules";

export function ModuleRail() {
  const activeModule = useStore((s) => s.activeModule);
  const setModule = useStore((s) => s.setModule);

  return (
    <div className="panel">
      <h3 className="panel-title">
        <span className="dot" /> Modules
      </h3>
      <div className="module-rail">
        <div className="rail-items">
          {MODULES.map((m) => (
            <button
              key={m.id}
              className={`rail-btn${activeModule === m.id ? " active" : ""}`}
              onClick={() => setModule(m.id)}
              title={`${m.label} — ${m.srs}`}
            >
              <span className="rail-icon">{m.icon}</span>
              <span className="rail-label">{m.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

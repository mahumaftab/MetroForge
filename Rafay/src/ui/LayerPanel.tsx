import { useStore } from "../store/useStore";
import type { LayerState } from "../types";

interface LayerDef {
  key: keyof LayerState;
  name: string;
  swatch: string;
}

const LAYERS: LayerDef[] = [
  { key: "buildings", name: "Buildings", swatch: "#cfcabf" },
  { key: "roads", name: "Roads", swatch: "#3b404c" },
  { key: "water", name: "Water", swatch: "#2f6f9f" },
  { key: "green", name: "Green space", swatch: "#6f9f57" },
  { key: "shadows", name: "Shadows", swatch: "linear-gradient(135deg,#2a3545,#0e1524)" },
  {
    key: "sunExposure",
    name: "Solar access (est.)",
    swatch: "linear-gradient(90deg,#27368a,#8fcb4f,#f7e63c)",
  },
  { key: "labels", name: "Place names", swatch: "linear-gradient(135deg,#e8edf6,#9fd0ef)" },
];

export function LayerPanel() {
  const layers = useStore((s) => s.layers);
  const toggleLayer = useStore((s) => s.toggleLayer);

  return (
    <div className="panel">
      <h3 className="panel-title">
        <span className="dot" /> Layers
      </h3>
      <div className="layer-list">
        {LAYERS.map((l) => (
          <button key={l.key} className="layer-item" onClick={() => toggleLayer(l.key)}>
            <span className="layer-swatch" style={{ background: l.swatch }} />
            <span className="layer-name">{l.name}</span>
            <span className={`switch${layers[l.key] ? " on" : ""}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

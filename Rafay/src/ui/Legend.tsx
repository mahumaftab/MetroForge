import { useStore } from "../store/useStore";

export function Legend() {
  const on = useStore((s) => s.layers.sunExposure);
  if (!on) return null;
  return (
    <div className="legend">
      <div className="legend-title">Relative solar access (estimated)</div>
      <div className="legend-bar" />
      <div className="legend-scale">
        <span>Low</span>
        <span>High</span>
      </div>
    </div>
  );
}

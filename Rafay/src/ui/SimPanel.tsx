import { useStore } from "../store/useStore";
import type { SimKind } from "../sim/simulation";
import type { ModuleId } from "../types";
import { ModuleHeader } from "./ModuleHeader";

const CFG: Record<
  SimKind,
  { label: string; min: number; max: number; desc: string; hint: string }
> = {
  pedestrian: {
    label: "Pedestrians",
    min: 20,
    max: 600,
    desc: "Agents walk the real OSM footpath network between random origins and destinations.",
    hint: "Heatmap shows crowd density (§4.4.3).",
  },
  traffic: {
    label: "Vehicles",
    min: 20,
    max: 500,
    desc: "Vehicles drive the real road network along shortest routes.",
    hint: "Roads are tinted green→red by average congestion (§4.5.3).",
  },
  evacuation: {
    label: "People",
    min: 50,
    max: 1000,
    desc: "Everyone moves to their nearest marked exit across the walkable network.",
    hint: "Red segments mark evacuation bottlenecks (§4.8.3).",
  },
};

function EvacSparkline({ curve }: { curve: { t: number; frac: number }[] }) {
  if (!curve.length) return null;
  const w = 240;
  const h = 46;
  const maxT = curve[curve.length - 1].t || 1;
  const pts = curve
    .map((p) => `${(p.t / maxT) * w},${h - p.frac * h}`)
    .join(" ");
  return (
    <svg className="sparkline" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <polyline points={`0,${h} ${pts} ${w},0`} className="spark-fill" />
      <polyline points={pts} className="spark-line" />
    </svg>
  );
}

export function SimPanel({ kind }: { kind: SimKind }) {
  const cfg = CFG[kind];
  const city = useStore((s) => s.city);
  const sim = useStore((s) => s.sim);
  const simBuilding = useStore((s) => s.simBuilding);
  const pedCount = useStore((s) => s.pedCount);
  const carCount = useStore((s) => s.carCount);
  const evacCount = useStore((s) => s.evacCount);
  const exitCount = useStore((s) => s.exitCount);
  const setSimCount = useStore((s) => s.setSimCount);
  const setExitCount = useStore((s) => s.setExitCount);
  const runSim = useStore((s) => s.runSim);
  const clearSim = useStore((s) => s.clearSim);

  const count = kind === "pedestrian" ? pedCount : kind === "traffic" ? carCount : evacCount;
  const active = sim && sim.kind === kind;

  return (
    <div className="panel">
      <ModuleHeader id={kind as ModuleId} />
      <p className="module-desc">{cfg.desc}</p>

      <div className="field">
        <div className="label-row">
          <span className="label">{cfg.label}</span>
          <span className="label-value">{count}</span>
        </div>
        <input
          type="range"
          min={cfg.min}
          max={cfg.max}
          step={10}
          value={count}
          onChange={(e) => setSimCount(kind, Number(e.target.value))}
        />
      </div>

      {kind === "evacuation" && (
        <div className="field">
          <div className="label-row">
            <span className="label">Exits</span>
            <span className="label-value">{exitCount}</span>
          </div>
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={exitCount}
            onChange={(e) => setExitCount(Number(e.target.value))}
          />
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <button
          className="btn btn-primary"
          style={{ flex: 1 }}
          disabled={!city || simBuilding}
          onClick={() => runSim(kind)}
        >
          {simBuilding ? "Running…" : active ? "↻ Re-run" : "▶ Run simulation"}
        </button>
        {active && (
          <button className="btn btn-ghost" onClick={clearSim}>
            Clear
          </button>
        )}
      </div>

      {active && (
        <div className="sim-stats">
          {Object.entries(sim!.stats).map(([k, v]) => (
            <div className="info-row" key={k}>
              <span className="k">{k}</span>
              <span className="v">{v}</span>
            </div>
          ))}
          {kind === "evacuation" && sim!.evacCurve && (
            <div className="evac-chart">
              <div className="evac-chart-label">Evacuation progress (% cleared over time)</div>
              <EvacSparkline curve={sim!.evacCurve} />
            </div>
          )}
        </div>
      )}

      <p className="hint" style={{ marginTop: 12 }}>
        {cfg.hint} Use the timeline at the bottom to play, pause and scrub.
      </p>
    </div>
  );
}

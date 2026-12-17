import { useState } from "react";
import { useStore } from "../store/useStore";
import { ModuleHeader } from "./ModuleHeader";
import type { Comparison } from "../store/useStore";

function ComparisonTable({ cmp }: { cmp: Comparison }) {
  const rows: { label: string; b: number; s: number; unit: string; worseUp: boolean }[] = [
    { label: "Avg vehicle route", b: cmp.baseline.avgRoute, s: cmp.scenario.avgRoute, unit: "m", worseUp: true },
    { label: "Peak road load", b: cmp.baseline.peakLoad, s: cmp.scenario.peakLoad, unit: "", worseUp: true },
    { label: "Congested roads", b: cmp.baseline.congested, s: cmp.scenario.congested, unit: "", worseUp: true },
  ];
  return (
    <div className="cmp">
      <div className="cmp-head">
        <span>Metric</span>
        <span>Before</span>
        <span>After</span>
      </div>
      {rows.map((r) => {
        const delta = r.s - r.b;
        const worse = r.worseUp ? delta > 0.5 : delta < -0.5;
        const better = r.worseUp ? delta < -0.5 : delta > 0.5;
        return (
          <div className="cmp-row" key={r.label}>
            <span className="cmp-label">{r.label}</span>
            <span className="cmp-val">
              {Math.round(r.b)}
              {r.unit}
            </span>
            <span className={`cmp-val ${worse ? "cmp-worse" : better ? "cmp-better" : ""}`}>
              {Math.round(r.s)}
              {r.unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ScenarioPanel() {
  const [name, setName] = useState("");
  const editTool = useStore((s) => s.editTool);
  const setEditTool = useStore((s) => s.setEditTool);
  const closedRoads = useStore((s) => s.closedRoads);
  const removedBuildings = useStore((s) => s.removedBuildings);
  const clearScenario = useStore((s) => s.clearScenario);
  const saveScenario = useStore((s) => s.saveScenario);
  const scenarios = useStore((s) => s.scenarios);
  const loadScenarioById = useStore((s) => s.loadScenarioById);
  const deleteScenario = useStore((s) => s.deleteScenario);
  const comparison = useStore((s) => s.comparison);
  const comparing = useStore((s) => s.comparing);
  const runComparison = useStore((s) => s.runComparison);

  const hasEdits = closedRoads.size > 0 || removedBuildings.size > 0;

  return (
    <div className="panel">
      <ModuleHeader id="scenario" />
      <p className="module-desc">
        Modify the city, then compare the result against the untouched baseline. The original model is
        always preserved.
      </p>

      <div className="label" style={{ marginBottom: 6 }}>
        Edit tools — then click in the 3D view
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          className={`btn ${editTool === "closeRoad" ? "btn-primary" : "btn-ghost"}`}
          style={{ flex: 1 }}
          onClick={() => setEditTool("closeRoad")}
        >
          ⛔ Close roads
        </button>
        <button
          className={`btn ${editTool === "removeBuilding" ? "btn-primary" : "btn-ghost"}`}
          style={{ flex: 1 }}
          onClick={() => setEditTool("removeBuilding")}
        >
          🏚 Remove buildings
        </button>
      </div>

      <div className="edit-summary">
        <span>
          <b>{closedRoads.size}</b> roads closed
        </span>
        <span>
          <b>{removedBuildings.size}</b> buildings removed
        </span>
        {hasEdits && (
          <button className="link-btn" onClick={clearScenario}>
            Reset
          </button>
        )}
      </div>

      <div className="search" style={{ marginTop: 12 }}>
        <input
          className="search-input"
          placeholder="Scenario name…"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className="btn btn-ghost"
          disabled={!hasEdits}
          onClick={() => {
            saveScenario(name);
            setName("");
          }}
        >
          Save
        </button>
      </div>

      <button
        className="btn btn-primary btn-block"
        style={{ marginTop: 12 }}
        disabled={!hasEdits || comparing}
        onClick={runComparison}
      >
        {comparing ? "Comparing…" : "⚖ Compare traffic before / after"}
      </button>

      {comparison && <ComparisonTable cmp={comparison} />}

      {scenarios.length > 0 && (
        <>
          <div className="label" style={{ margin: "14px 0 6px" }}>
            Saved scenarios
          </div>
          <div className="scenario-list">
            {scenarios.map((s) => (
              <div className="scenario-item" key={s.id}>
                <div className="scenario-meta">
                  <div className="scenario-name">{s.name}</div>
                  <div className="scenario-sub">
                    {s.closedRoads.length} roads · {s.removedBuildings.length} buildings
                  </div>
                </div>
                <button className="link-btn" onClick={() => loadScenarioById(s.id)}>
                  Load
                </button>
                <button className="link-btn danger" onClick={() => deleteScenario(s.id)}>
                  ✕
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

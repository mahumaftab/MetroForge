import { useMemo } from "react";
import { useStore } from "../store/useStore";
import { ModuleHeader } from "./ModuleHeader";
import { computeFlood } from "../sim/flood";
import { clamp } from "../lib/geo";

export function FloodPanel() {
  const city = useStore((s) => s.city);
  const terrain = useStore((s) => s.terrain);
  const terrainStatus = useStore((s) => s.terrainStatus);
  const terrainError = useStore((s) => s.terrainError);
  const waterLevel = useStore((s) => s.waterLevel);
  const fetchTerrain = useStore((s) => s.fetchTerrain);
  const setWaterLevel = useStore((s) => s.setWaterLevel);

  const flood = useMemo(
    () => (terrain ? computeFlood(terrain, waterLevel) : null),
    [terrain, waterLevel],
  );
  const maxLevel = terrain ? clamp(Math.ceil(terrain.max - terrain.min) + 5, 5, 25) : 10;

  return (
    <div className="panel">
      <ModuleHeader id="flood" />
      <p className="module-desc">
        Raise the water level over real terrain elevation to reveal low-lying, flood-prone areas.
      </p>

      {terrainStatus !== "ready" && (
        <>
          <button
            className="btn btn-primary btn-block"
            disabled={!city || terrainStatus === "loading"}
            onClick={fetchTerrain}
          >
            {terrainStatus === "loading" ? "Loading elevation…" : "⛰ Load terrain elevation"}
          </button>
          {terrainStatus === "error" && <div className="notice error">{terrainError}</div>}
          <p className="hint" style={{ marginTop: 10 }}>
            Elevation from the Open-Meteo / Copernicus DEM (~90 m).
          </p>
        </>
      )}

      {terrain && flood && (
        <>
          <div className="field" style={{ marginTop: 4 }}>
            <div className="label-row">
              <span className="label">Water rise</span>
              <span className="label-value">+{waterLevel.toFixed(1)} m</span>
            </div>
            <input
              type="range"
              min={0}
              max={maxLevel}
              step={0.5}
              value={waterLevel}
              onChange={(e) => setWaterLevel(Number(e.target.value))}
            />
          </div>

          <div className="sim-stats">
            <div className="info-row">
              <span className="k">Flooded area</span>
              <span className="v">{(flood.floodedFrac * 100).toFixed(0)}%</span>
            </div>
            <div className="info-row">
              <span className="k">Max depth</span>
              <span className="v">{flood.maxDepth.toFixed(1)} m</span>
            </div>
            <div className="info-row">
              <span className="k">Terrain relief</span>
              <span className="v">{flood.relief.toFixed(0)} m</span>
            </div>
            <div className="info-row">
              <span className="k">Elevation range</span>
              <span className="v">
                {terrain.min.toFixed(0)}–{terrain.max.toFixed(0)} m
              </span>
            </div>
          </div>

          <div className="legend-inline">
            <span>Shallow</span>
            <div className="depth-bar" />
            <span>Deep</span>
          </div>

          <p className="hint" style={{ marginTop: 10 }}>
            Static water-level (bathtub) model — it maps where water would pool, but does not route flow
            or model drainage capacity (§5.2.3).
          </p>
        </>
      )}
    </div>
  );
}

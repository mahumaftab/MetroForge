import { useState } from "react";
import { useStore } from "../store/useStore";
import { AREA_PRESETS, CONFIG } from "../config/presets";

export function AreaControls() {
  const [query, setQuery] = useState("");
  const loadArea = useStore((s) => s.loadArea);
  const searchAndLoad = useStore((s) => s.searchAndLoad);
  const setRadius = useStore((s) => s.setRadius);
  const reload = useStore((s) => s.reload);
  const radius = useStore((s) => s.radius);
  const city = useStore((s) => s.city);
  const status = useStore((s) => s.status);
  const loading = status === "loading";

  const activeId = city
    ? AREA_PRESETS.find(
        (p) =>
          Math.abs(p.center.lat - city.center.lat) < 1e-4 &&
          Math.abs(p.center.lon - city.center.lon) < 1e-4,
      )?.id
    : undefined;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchAndLoad(query);
  };

  return (
    <div className="panel">
      <h3 className="panel-title">
        <span className="dot" /> Area
      </h3>

      <form className="search" onSubmit={submitSearch}>
        <input
          className="search-input"
          placeholder="Search a city or place…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={loading || !query.trim()}>
          Go
        </button>
      </form>

      <div className="preset-grid" style={{ marginTop: 12 }}>
        {AREA_PRESETS.map((p) => (
          <button
            key={p.id}
            className={`preset-btn${activeId === p.id ? " active" : ""}`}
            disabled={loading}
            onClick={() => {
              setRadius(p.radius);
              loadArea(p.center, p.radius, p.name);
            }}
          >
            <div className="preset-name">{p.name}</div>
            <div className="preset-country">{p.country}</div>
          </button>
        ))}
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <div className="label-row">
          <span className="label">Load radius</span>
          <span className="label-value">{radius} m</span>
        </div>
        <input
          type="range"
          min={CONFIG.minRadius}
          max={CONFIG.maxRadius}
          step={50}
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
        />
      </div>

      <button
        className="btn btn-ghost btn-block"
        style={{ marginTop: 12 }}
        disabled={loading || !city}
        onClick={reload}
      >
        ↻ Reload area at {radius} m
      </button>
    </div>
  );
}

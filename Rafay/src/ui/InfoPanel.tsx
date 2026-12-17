import { useStore } from "../store/useStore";
import { CONFIG } from "../config/presets";

const TAG_KEYS = [
  "building",
  "building:levels",
  "height",
  "building:material",
  "amenity",
  "addr:street",
  "addr:housenumber",
];

export function InfoPanel() {
  const sel = useStore((s) => s.selection);
  const setSelection = useStore((s) => s.setSelection);
  if (!sel) return null;

  const floors = Math.max(1, Math.round((sel.height - sel.base) / CONFIG.metersPerLevel));
  const type =
    sel.tags.building && sel.tags.building !== "yes" ? sel.tags.building : "Building";
  const tags = TAG_KEYS.filter((k) => sel.tags[k]).map((k) => [k, sel.tags[k]] as const);

  return (
    <div className="info-card">
      <div className="info-header">
        <div>
          <div className="info-title">{sel.name || "Unnamed building"}</div>
          <div className="info-sub">
            {type.replace(/_/g, " ")} · #{sel.id}
          </div>
        </div>
        <button className="info-close" onClick={() => setSelection(null)} aria-label="Close">
          ×
        </button>
      </div>
      <div className="info-body">
        <div className="info-row">
          <span className="k">Height</span>
          <span className="v">
            {sel.height.toFixed(1)} m
            <span className={`badge ${sel.estimatedHeight ? "badge-warn" : "badge-good"}`}>
              {sel.estimatedHeight ? "estimated" : "OSM"}
            </span>
          </span>
        </div>
        <div className="info-row">
          <span className="k">Floors (est.)</span>
          <span className="v">{floors}</span>
        </div>
        {sel.base > 0 && (
          <div className="info-row">
            <span className="k">Base offset</span>
            <span className="v">{sel.base.toFixed(1)} m</span>
          </div>
        )}
        <div className="info-row">
          <span className="k">Footprint</span>
          <span className="v">{Math.round(sel.area).toLocaleString()} m²</span>
        </div>

        {tags.length > 0 && (
          <div className="tag-list">
            {tags.map(([k, v]) => (
              <span className="tag" key={k}>
                {k.replace("addr:", "").replace("building:", "")}: <b>{v}</b>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

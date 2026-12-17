import { useStore } from "../store/useStore";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function StatsBar() {
  const city = useStore((s) => s.city);
  const areaName = useStore((s) => s.areaName);
  if (!city) return null;

  const s = city.stats;
  const realPct = s.buildingCount ? Math.round((s.buildingsWithRealHeight / s.buildingCount) * 100) : 0;

  return (
    <>
      <div className="stats-bar">
        <Stat value={s.buildingCount.toLocaleString()} label="Buildings" />
        <Stat value={s.roadCount.toLocaleString()} label="Roads" />
        <Stat value={`${s.maxHeight.toFixed(0)} m`} label="Tallest" />
        <Stat value={`${realPct}%`} label="Real heights" />
      </div>
      <div className="area-chip">
        <div className="area-label">Loaded area</div>
        <div className="area-name">{areaName}</div>
      </div>
    </>
  );
}

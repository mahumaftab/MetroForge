import { useStore } from "../store/useStore";
import { DEFAULT_PRESET } from "../config/presets";
import { dateFromLocal, getSunPosition } from "../lib/sun";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function formatHour(hour: number): string {
  let h = Math.floor(hour);
  let m = Math.round((hour - h) * 60);
  if (m >= 60) {
    m -= 60;
    h += 1;
  }
  return `${String(Math.min(h, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function SunPanel() {
  const sun = useStore((s) => s.sun);
  const city = useStore((s) => s.city);
  const setSunHour = useStore((s) => s.setSunHour);
  const setSunDate = useStore((s) => s.setSunDate);

  const center = city?.center ?? DEFAULT_PRESET.center;
  const date = dateFromLocal(sun.year, sun.month, sun.day, sun.hour, sun.utcOffsetMinutes);
  const altDeg = (getSunPosition(date, center.lat, center.lon).altitude * 180) / Math.PI;
  const above = altDeg > 0;

  return (
    <div className="panel">
      <h3 className="panel-title">
        <span className="dot" /> Sun &amp; Shadow
      </h3>

      <div className="sun-readout">
        <div className="sun-time">{formatHour(sun.hour)}</div>
        <div className="sun-meta">
          <div>
            <span className="sun-alt">{above ? `${altDeg.toFixed(0)}°` : "—"}</span>{" "}
            {above ? "above horizon" : "below horizon"}
          </div>
          <div>
            {MONTHS[sun.month - 1]} {sun.day}, {sun.year}
          </div>
        </div>
      </div>

      <div className="field">
        <div className="label-row">
          <span className="label">Time of day</span>
          <span className="label-value">{formatHour(sun.hour)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={24}
          step={0.25}
          value={sun.hour}
          onChange={(e) => setSunHour(Number(e.target.value))}
        />
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSunHour(7)}>
          Dawn
        </button>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSunHour(13)}>
          Noon
        </button>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSunHour(18)}>
          Dusk
        </button>
      </div>

      <div className="date-row" style={{ marginTop: 12 }}>
        <select
          value={sun.month}
          onChange={(e) => {
            const m = Number(e.target.value);
            const d = Math.min(sun.day, daysInMonth(sun.year, m));
            setSunDate(sun.year, m, d);
          }}
        >
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select value={sun.day} onChange={(e) => setSunDate(sun.year, sun.month, Number(e.target.value))}>
          {Array.from({ length: daysInMonth(sun.year, sun.month) }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

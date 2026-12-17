import { useStore } from "../store/useStore";

function fmt(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function TimeBar() {
  const sim = useStore((s) => s.sim);
  const activeModule = useStore((s) => s.activeModule);
  const simTime = useStore((s) => s.simTime);
  const playing = useStore((s) => s.playing);
  const simSpeed = useStore((s) => s.simSpeed);
  const togglePlay = useStore((s) => s.togglePlay);
  const setSimTime = useStore((s) => s.setSimTime);
  const setSimSpeed = useStore((s) => s.setSimSpeed);

  if (!sim || sim.kind !== activeModule) return null;
  const dur = sim.duration;

  return (
    <div className="timebar">
      <button className="play-btn" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
        {playing ? "❚❚" : "▶"}
      </button>
      <span className="time-cur">{fmt(simTime)}</span>
      <input
        type="range"
        className="time-scrub"
        min={0}
        max={dur}
        step={dur / 600}
        value={simTime}
        onChange={(e) => setSimTime(Number(e.target.value))}
      />
      <span className="time-dur">{fmt(dur)}</span>
      <div className="speed-group">
        {[1, 4, 8].map((s) => (
          <button
            key={s}
            className={`speed-btn${simSpeed === s ? " active" : ""}`}
            onClick={() => setSimSpeed(s)}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  );
}

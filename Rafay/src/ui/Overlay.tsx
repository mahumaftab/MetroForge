import { useStore } from "../store/useStore";

export function Overlay() {
  const status = useStore((s) => s.status);
  const message = useStore((s) => s.loadingMessage);
  const error = useStore((s) => s.error);
  const reload = useStore((s) => s.reload);

  if (status === "loading") {
    return (
      <div className="overlay">
        <div className="overlay-card">
          <div className="spinner" />
          <div className="overlay-msg">{message || "Loading…"}</div>
          <div className="overlay-sub">Fetching live data from OpenStreetMap</div>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="overlay">
        <div className="overlay-card overlay-error">
          <div className="overlay-msg">Couldn’t load this area</div>
          <div className="overlay-sub">{error}</div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={reload}>
            ↻ Try again
          </button>
        </div>
      </div>
    );
  }

  return null;
}

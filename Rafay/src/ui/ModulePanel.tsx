import { useStore } from "../store/useStore";
import { ModuleHeader } from "./ModuleHeader";
import { SunPanel } from "./SunPanel";

function ExplorePanel() {
  return (
    <div className="panel">
      <ModuleHeader id="explore" />
      <p className="module-desc">
        Navigate the 3D city built live from OpenStreetMap. Click any building to inspect its height,
        floors and footprint.
      </p>
      <ul className="task-list">
        <li>Rotate: left-drag · Move: right-drag or arrow keys · Zoom: scroll</li>
        <li>Toggle buildings, roads, water &amp; parks in Layers</li>
        <li>Open Sun &amp; Shadow to study daylight and shadows</li>
      </ul>
    </div>
  );
}

export function ModulePanel() {
  const activeModule = useStore((s) => s.activeModule);

  switch (activeModule) {
    case "sun":
      return <SunPanel />;
    case "explore":
    default:
      return <ExplorePanel />;
  }
}

import { useStore } from "../store/useStore";
import { ModuleHeader } from "./ModuleHeader";
import { SunPanel } from "./SunPanel";
import { SimPanel } from "./SimPanel";
import { ScenarioPanel } from "./ScenarioPanel";
import { ValidationPanel } from "./ValidationPanel";
import { FloodPanel } from "./FloodPanel";

function ExplorePanel() {
  return (
    <div className="panel">
      <ModuleHeader id="explore" />
      <p className="module-desc">
        Navigate the 3D city built live from OpenStreetMap. Click any building to inspect its height,
        floors and footprint.
      </p>
      <ul className="task-list">
        <li>Drag to orbit · right-drag to pan · scroll to zoom</li>
        <li>Toggle buildings, roads, water &amp; parks in Layers</li>
        <li>Pick a simulation module to analyse the area</li>
      </ul>
    </div>
  );
}

export function ModulePanel() {
  const activeModule = useStore((s) => s.activeModule);

  switch (activeModule) {
    case "sun":
      return <SunPanel />;
    case "flood":
      return <FloodPanel />;
    case "pedestrian":
      return <SimPanel kind="pedestrian" />;
    case "traffic":
      return <SimPanel kind="traffic" />;
    case "evacuation":
      return <SimPanel kind="evacuation" />;
    case "scenario":
      return <ScenarioPanel />;
    case "validation":
      return <ValidationPanel />;
    case "explore":
    default:
      return <ExplorePanel />;
  }
}

import { Sidebar } from "./Sidebar";
import { SceneCanvas } from "../scene/SceneCanvas";
import { StatsBar } from "./StatsBar";
import { InfoPanel } from "./InfoPanel";
import { Legend } from "./Legend";
import { Overlay } from "./Overlay";
import { TimeBar } from "./TimeBar";
import { EditHint } from "./EditHint";

export function Dashboard() {
  return (
    <div className="app">
      <Sidebar />
      <div className="viewport">
        <SceneCanvas />
        <StatsBar />
        <Legend />
        <InfoPanel />
        <TimeBar />
        <EditHint />
        <Overlay />
      </div>
    </div>
  );
}

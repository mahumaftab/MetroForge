import { Sidebar } from "./Sidebar";
import { SceneCanvas } from "../scene/SceneCanvas";
import { StatsBar } from "./StatsBar";
import { InfoPanel } from "./InfoPanel";
import { Legend } from "./Legend";
import { Overlay } from "./Overlay";
import { HowToCard } from "../components/HowToCard";

export function Dashboard() {
  return (
    <div className="app">
      <HowToCard />
      <Sidebar />
      <div className="viewport">
        <SceneCanvas />
        <StatsBar />
        <Legend />
        <InfoPanel />
        <Overlay />
      </div>
    </div>
  );
}

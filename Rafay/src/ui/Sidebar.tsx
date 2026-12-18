import { AreaControls } from "./AreaControls";
import { LayerPanel } from "./LayerPanel";
import { ModuleRail } from "./ModuleRail";
import { ModulePanel } from "./ModulePanel";
import { ThemeToggle } from "../components/ThemeToggle";
import { HelpModal } from "../components/HelpModal";
import { AccountControl } from "../components/auth/AccountControl";

function Logo() {
  return (
    <svg className="brand-logo" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mf-g" x1="0" y1="0" x2="48" y2="48">
          <stop offset="0" stopColor="#1fc6ff" />
          <stop offset="1" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      <path
        d="M24 3 42 13.5v21L24 45 6 34.5v-21L24 3Z"
        stroke="url(#mf-g)"
        strokeWidth="2.5"
        fill="rgba(31,198,255,0.06)"
      />
      <rect x="15" y="25" width="5" height="12" rx="1" fill="url(#mf-g)" />
      <rect x="21.5" y="19" width="5" height="18" rx="1" fill="url(#mf-g)" />
      <rect x="28" y="23" width="5" height="14" rx="1" fill="url(#mf-g)" />
    </svg>
  );
}

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo />
        <div>
          <div className="brand-name">
            Metro<span>Forge</span>
          </div>
          <div className="brand-sub">CITY-SCALE DIGITAL TWIN</div>
        </div>
      </div>

      <AccountControl />

      <div className="sidebar-tools">
        <ThemeToggle />
        <HelpModal />
      </div>

      <div className="sidebar-scroll">
        <AreaControls />
        <ModuleRail />
        <ModulePanel />
        <LayerPanel />
      </div>

      <div className="sidebar-footer">
        Map data © OpenStreetMap contributors (ODbL). Building heights are estimated where OSM data is
        unavailable.
      </div>
    </aside>
  );
}

import type { ModuleId } from "../types";
import { MODULE_MAP } from "../config/modules";

export function ModuleHeader({ id }: { id: ModuleId }) {
  const m = MODULE_MAP[id];
  return (
    <div className="module-head">
      <div className="module-head-icon">{m.icon}</div>
      <div className="module-head-text">
        <div className="module-head-title">{m.label}</div>
        <div className="module-head-owner">{m.srs}</div>
      </div>
    </div>
  );
}

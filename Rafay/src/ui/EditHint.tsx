import { useStore } from "../store/useStore";

export function EditHint() {
  const editTool = useStore((s) => s.editTool);
  if (editTool === "none") return null;
  const msg =
    editTool === "closeRoad"
      ? "⛔ Click roads in the view to close or reopen them"
      : "🏚 Click buildings in the view to remove or restore them";
  return <div className="edit-hint">{msg}</div>;
}

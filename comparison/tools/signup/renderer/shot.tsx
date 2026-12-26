import { createRoot } from "react-dom/client";
import "./src/index.css";
import { BY_ID } from "./src/screens";
import { Device } from "./src/kit";

const id = new URLSearchParams(location.search).get("id") ?? "checkin-student";
const dark = new URLSearchParams(location.search).has("dark");
const s = BY_ID.get(id);
const root = createRoot(document.getElementById("root")!);
root.render(
  <div className="gc" style={{ width: 390, height: 844 }}>
    <Device dark={dark}>{s!.render()}</Device>
  </div>,
);
document.fonts.ready.then(() => { (window as any).__ready = true; });

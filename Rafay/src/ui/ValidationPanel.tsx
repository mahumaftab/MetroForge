import { useMemo, useRef, useState } from "react";
import { useStore } from "../store/useStore";
import { ModuleHeader } from "./ModuleHeader";
import { project } from "../lib/geo";
import type { RoadGraph } from "../sim/graph";

interface MPoint {
  name: string;
  x: number;
  z: number;
  observed: number;
  simulated: number;
}

function simulatedAt(graph: RoadGraph, load: Float32Array, x: number, z: number): number {
  const node = graph.nearestNode(x, z, true, false);
  if (node < 0) return 0;
  let v = 0;
  for (const nb of graph.adjacency[node]) v = Math.max(v, load[nb.edge] ?? 0);
  return v;
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Report {
  mae: number;
  rmse: number;
  accuracy: number;
  divergent: number;
  points: MPoint[];
}

function computeReport(points: MPoint[]): Report {
  if (!points.length) return { mae: 0, rmse: 0, accuracy: 0, divergent: 0, points };
  let sumAbs = 0;
  let sumSq = 0;
  let sumObs = 0;
  let divergent = 0;
  for (const p of points) {
    const e = p.observed - p.simulated;
    sumAbs += Math.abs(e);
    sumSq += e * e;
    sumObs += p.observed;
    if (Math.abs(e) > 1.5) divergent++;
  }
  const n = points.length;
  const mae = sumAbs / n;
  const rmse = Math.sqrt(sumSq / n);
  const meanObs = sumObs / n || 1;
  const accuracy = Math.max(0, Math.min(100, 100 * (1 - rmse / (meanObs + 1))));
  return { mae, rmse, accuracy, divergent, points };
}

export function ValidationPanel() {
  const graph = useStore((s) => s.graph);
  const sim = useStore((s) => s.sim);
  const city = useStore((s) => s.city);
  const fileRef = useRef<HTMLInputElement>(null);
  const [points, setPoints] = useState<MPoint[]>([]);
  const [note, setNote] = useState<string>("");

  const trafficReady = sim && sim.kind === "traffic" && sim.edgeLoad && graph;
  const report = useMemo(() => computeReport(points), [points]);

  const generateDemo = () => {
    if (!graph || !sim?.edgeLoad) return;
    const rng = mulberry(99);
    const out: MPoint[] = [];
    let tries = 0;
    while (out.length < 24 && tries < 400) {
      tries++;
      const id = Math.floor(rng() * graph.nodes.length);
      const n = graph.nodes[id];
      const simulated = simulatedAt(graph, sim.edgeLoad, n.x, n.z);
      if (simulated <= 0.2 && rng() > 0.3) continue;

      const observed = Math.max(0, simulated * (0.82 + rng() * 0.36) + (rng() - 0.5));
      out.push({ name: `Sensor ${out.length + 1}`, x: n.x, z: n.z, observed, simulated });
    }
    setPoints(out);
    setNote(`Generated ${out.length} synthetic sensor readings from the current traffic run (demo).`);
  };

  const onFile = async (file: File) => {
    if (!graph || !sim?.edgeLoad || !city) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const arr: any[] = Array.isArray(data) ? data : data.points;
      if (!Array.isArray(arr)) throw new Error("Expected an array of {name,lat,lon,observed}.");
      const out: MPoint[] = [];
      for (const d of arr) {
        if (typeof d.lat !== "number" || typeof d.lon !== "number") continue;
        const [x, z] = project(d.lat, d.lon, city.center);
        out.push({
          name: String(d.name ?? `Point ${out.length + 1}`),
          x,
          z,
          observed: Number(d.observed) || 0,
          simulated: simulatedAt(graph, sim.edgeLoad, x, z),
        });
      }
      setPoints(out);
      setNote(`Loaded ${out.length} measurement points from ${file.name}.`);
    } catch (err) {
      setNote(err instanceof Error ? `Import failed: ${err.message}` : "Import failed.");
    }
  };

  return (
    <div className="panel">
      <ModuleHeader id="validation" />
      <p className="module-desc">
        Compare simulated traffic against real-world measurements and score the model's accuracy.
      </p>

      {!trafficReady ? (
        <div className="notice">
          Run the <b>Traffic</b> module first, then return here to validate it against measurements.
        </div>
      ) : (
        <>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={generateDemo}>
              Generate demo data
            </button>
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              style={{ display: "none" }}
              onChange={(e) => e.target.files && onFile(e.target.files[0])}
            />
          </div>
          {note && <div className="notice" style={{ marginTop: 10 }}>{note}</div>}

          {points.length > 0 && (
            <>
              <div className="val-grid">
                <div className="val-metric">
                  <div className="val-value">{report.accuracy.toFixed(0)}%</div>
                  <div className="val-label">Accuracy</div>
                </div>
                <div className="val-metric">
                  <div className="val-value">{report.mae.toFixed(2)}</div>
                  <div className="val-label">MAE</div>
                </div>
                <div className="val-metric">
                  <div className="val-value">{report.rmse.toFixed(2)}</div>
                  <div className="val-label">RMSE</div>
                </div>
                <div className="val-metric">
                  <div className="val-value">{report.divergent}</div>
                  <div className="val-label">Divergent</div>
                </div>
              </div>

              <div className="val-table">
                <div className="val-row val-head">
                  <span>Location</span>
                  <span>Obs.</span>
                  <span>Sim.</span>
                  <span>Err</span>
                </div>
                {report.points.slice(0, 8).map((p, i) => {
                  const e = p.observed - p.simulated;
                  return (
                    <div className="val-row" key={i}>
                      <span className="val-name">{p.name}</span>
                      <span>{p.observed.toFixed(1)}</span>
                      <span>{p.simulated.toFixed(1)}</span>
                      <span className={Math.abs(e) > 1.5 ? "cmp-worse" : ""}>{e.toFixed(1)}</span>
                    </div>
                  );
                })}
              </div>
              <p className="hint" style={{ marginTop: 10 }}>
                Demo readings are synthetic and clearly estimated (§5.2.3). Import JSON of
                {" "}
                <span className="kbd">{`{name,lat,lon,observed}`}</span> for real measurements.
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}

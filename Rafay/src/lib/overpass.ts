import type { BBox, LatLon } from "../types";
import { CONFIG } from "../config/presets";
import { bboxFromCenter } from "./geo";

export interface OsmGeomPoint {
  lat: number;
  lon: number;
}

export interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;

  geometry?: OsmGeomPoint[];

  members?: {
    type: string;
    ref: number;
    role: string;
    geometry?: OsmGeomPoint[];
  }[];
}

export interface OverpassResponse {
  elements: OsmElement[];
}

function buildQuery(bbox: BBox): string {
  const b = `${bbox.south},${bbox.west},${bbox.north},${bbox.east}`;
  return `[out:json][timeout:90];
(
  way["building"](${b});
  relation["building"]["type"="multipolygon"](${b});
  way["building:part"](${b});
  way["highway"](${b});
  way["natural"="water"](${b});
  way["waterway"~"riverbank|dock|canal"](${b});
  relation["natural"="water"](${b});
  way["leisure"~"park|garden|pitch"](${b});
  way["landuse"~"grass|forest|meadow|recreation_ground|village_green|cemetery"](${b});
  way["natural"="wood"](${b});
);
out geom;`;
}

export class OverpassError extends Error {}

export async function fetchCityData(
  center: LatLon,
  radius: number,
  signal?: AbortSignal,
): Promise<{ elements: OsmElement[]; bbox: BBox }> {
  const bbox = bboxFromCenter(center, radius);
  const query = buildQuery(bbox);
  const body = "data=" + encodeURIComponent(query);

  let lastErr: unknown = null;
  for (const endpoint of CONFIG.overpassEndpoints) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal,
      });
      if (!res.ok) {
        lastErr = new OverpassError(`${endpoint} responded ${res.status}`);
        continue;
      }
      const json = (await res.json()) as OverpassResponse;
      if (!json || !Array.isArray(json.elements)) {
        lastErr = new OverpassError(`${endpoint} returned malformed data`);
        continue;
      }
      return { elements: json.elements, bbox };
    } catch (err) {
      if (signal?.aborted) throw err;
      lastErr = err;
    }
  }
  throw new OverpassError(
    "Could not reach any OpenStreetMap data server. Please check your connection and try again. " +
      (lastErr instanceof Error ? `(${lastErr.message})` : ""),
  );
}

export interface GeocodeResult {
  name: string;
  center: LatLon;
}

export async function geocode(query: string, signal?: AbortSignal): Promise<GeocodeResult | null> {
  const url = `${CONFIG.nominatimEndpoint}?format=json&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) throw new OverpassError(`Geocoding failed (${res.status})`);
  const results = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
  if (!results.length) return null;
  const r = results[0];
  return {
    name: r.display_name,
    center: { lat: parseFloat(r.lat), lon: parseFloat(r.lon) },
  };
}

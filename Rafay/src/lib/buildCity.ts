import type {
  AreaFeature,
  BBox,
  BuildingFeature,
  CityModel,
  LatLon,
  RoadFeature,
  Vec2,
} from "../types";
import { CONFIG } from "../config/presets";
import { normalizeRing, polygonArea, project } from "./geo";
import type { OsmElement, OsmGeomPoint } from "./overpass";

function parseLength(v?: string): number | null {
  if (!v) return null;
  const m = v.match(/^\s*([\d.]+)/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return isNaN(n) ? null : n;
}

function jitter(id: number, amp: number): number {
  const x = Math.sin(id * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * amp;
}

function buildingHeight(tags: Record<string, string>): { height: number; estimated: boolean } {
  const h = parseLength(tags.height) ?? parseLength(tags["building:height"]);
  if (h != null && h > 0) return { height: h, estimated: false };
  const levels = parseLength(tags["building:levels"]) ?? parseLength(tags.levels);
  if (levels != null && levels > 0) {
    return { height: levels * CONFIG.metersPerLevel, estimated: false };
  }
  return { height: CONFIG.defaultBuildingHeight, estimated: true };
}

function buildingBase(tags: Record<string, string>): number {
  const minH = parseLength(tags.min_height) ?? parseLength(tags["building:min_height"]);
  if (minH != null) return minH;
  const minLevel = parseLength(tags["building:min_level"]);
  if (minLevel != null) return minLevel * CONFIG.metersPerLevel;
  return 0;
}

const ROAD_WIDTH: Record<string, number> = {
  motorway: 15,
  motorway_link: 9,
  trunk: 13,
  trunk_link: 8,
  primary: 11,
  primary_link: 7,
  secondary: 9,
  tertiary: 7,
  residential: 5.5,
  living_street: 5,
  unclassified: 5,
  service: 3.5,
  pedestrian: 4,
  footway: 2.2,
  path: 2,
  cycleway: 2.2,
  steps: 2,
  track: 3,
};

function roadWidth(kind: string): number {
  return ROAD_WIDTH[kind] ?? 4.5;
}

const SKIP_ROADS = new Set(["proposed", "construction", "razed", "abandoned", "raceway"]);

function isWater(tags: Record<string, string>): boolean {
  return (
    tags.natural === "water" ||
    tags.waterway === "riverbank" ||
    tags.waterway === "dock" ||
    tags.waterway === "canal"
  );
}

const GREEN_LANDUSE = new Set([
  "grass",
  "forest",
  "meadow",
  "recreation_ground",
  "village_green",
  "cemetery",
]);

function isGreen(tags: Record<string, string>): boolean {
  if (tags.leisure === "park" || tags.leisure === "garden" || tags.leisure === "pitch") return true;
  if (tags.natural === "wood") return true;
  return tags.landuse ? GREEN_LANDUSE.has(tags.landuse) : false;
}

export function buildCity(
  elements: OsmElement[],
  center: LatLon,
  bbox: BBox,
  radius: number,
): CityModel {
  const buildings: BuildingFeature[] = [];
  const roads: RoadFeature[] = [];
  const water: AreaFeature[] = [];
  const green: AreaFeature[] = [];
  let totalBuildingsFound = 0;

  const projectRing = (geom: OsmGeomPoint[]): Vec2[] => geom.map((p) => project(p.lat, p.lon, center));

  const addBuilding = (id: number, ring: Vec2[], tags: Record<string, string>) => {
    const norm = normalizeRing(ring);
    if (norm.length < 3) return;
    const area = polygonArea(norm);
    if (area < 8) return;
    const { height, estimated } = buildingHeight(tags);
    buildings.push({
      id,
      footprint: norm,
      height: Math.max(height + (estimated ? jitter(id, 9) : 0), 2.5),
      base: buildingBase(tags),
      area,
      name: tags.name,
      estimatedHeight: estimated,
      tags,
    });
  };

  const addArea = (
    list: AreaFeature[],
    id: number,
    ring: Vec2[],
    kind: "water" | "green",
    tags: Record<string, string>,
  ) => {
    const norm = normalizeRing(ring);
    if (norm.length < 3) return;
    if (polygonArea(norm) < 20) return;
    list.push({ id, polygon: norm, kind, name: tags.name, tags });
  };

  for (const el of elements) {
    const tags = el.tags ?? {};

    if (el.type === "way" && el.geometry && el.geometry.length) {
      if (tags.building || tags["building:part"]) {
        totalBuildingsFound++;
        addBuilding(el.id, projectRing(el.geometry), tags);
      } else if (tags.highway && !SKIP_ROADS.has(tags.highway)) {
        const path = projectRing(el.geometry);
        if (path.length >= 2) {
          roads.push({
            id: el.id,
            path,
            width: roadWidth(tags.highway),
            kind: tags.highway,
            name: tags.name,
            tags,
          });
        }
      } else if (isWater(tags)) {
        addArea(water, el.id, projectRing(el.geometry), "water", tags);
      } else if (isGreen(tags)) {
        addArea(green, el.id, projectRing(el.geometry), "green", tags);
      }
    } else if (el.type === "relation" && el.members) {
      const outers = el.members.filter((m) => m.role === "outer" && m.geometry && m.geometry.length);
      if (!outers.length) continue;
      if (tags.building) {
        totalBuildingsFound++;
        for (const m of outers) addBuilding(el.id, projectRing(m.geometry!), tags);
      } else if (isWater(tags)) {
        for (const m of outers) addArea(water, el.id, projectRing(m.geometry!), "water", tags);
      } else if (isGreen(tags)) {
        for (const m of outers) addArea(green, el.id, projectRing(m.geometry!), "green", tags);
      }
    }
  }

  buildings.sort((a, b) => b.area - a.area);
  const capped = buildings.slice(0, CONFIG.maxBuildings);

  const buildingsWithRealHeight = capped.filter((b) => !b.estimatedHeight).length;
  const maxHeight = capped.reduce((mx, b) => Math.max(mx, b.height), 0);

  return {
    center,
    bbox,
    radius,
    buildings: capped,
    roads,
    water,
    green,
    stats: {
      buildingCount: capped.length,
      totalBuildingsFound,
      roadCount: roads.length,
      waterCount: water.length,
      greenCount: green.length,
      buildingsWithRealHeight,
      maxHeight,
    },
  };
}

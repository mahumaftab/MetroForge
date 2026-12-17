export interface LatLon {
  lat: number;
  lon: number;
}

export interface BBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface AreaPreset {
  id: string;
  name: string;
  country: string;
  center: LatLon;

  radius: number;
}

export type Vec2 = [number, number];

export interface BuildingFeature {
  id: number;

  footprint: Vec2[];

  height: number;

  base: number;

  area: number;
  name?: string;

  estimatedHeight: boolean;
  tags: Record<string, string>;
}

export interface RoadFeature {
  id: number;
  path: Vec2[];

  width: number;

  kind: string;
  name?: string;
  tags: Record<string, string>;
}

export interface AreaFeature {
  id: number;

  polygon: Vec2[];
  kind: "water" | "green";
  name?: string;
  tags: Record<string, string>;
}

export interface CityModel {
  center: LatLon;
  bbox: BBox;
  radius: number;
  buildings: BuildingFeature[];
  roads: RoadFeature[];
  water: AreaFeature[];
  green: AreaFeature[];
  stats: CityStats;
}

export interface CityStats {
  buildingCount: number;

  totalBuildingsFound: number;
  roadCount: number;
  waterCount: number;
  greenCount: number;

  buildingsWithRealHeight: number;

  maxHeight: number;
}

export interface LayerState {
  buildings: boolean;
  roads: boolean;
  water: boolean;
  green: boolean;
  shadows: boolean;
  sunExposure: boolean;
}

export interface Selection {
  kind: "building";
  id: number;
  name?: string;
  height: number;
  base: number;
  area: number;
  estimatedHeight: boolean;
  tags: Record<string, string>;
}

export type LoadStatus = "idle" | "loading" | "ready" | "error";

export type ModuleId =
  | "explore"
  | "sun"
  | "pedestrian"
  | "traffic"
  | "evacuation"
  | "scenario"
  | "validation"
  | "flood";

export type EditTool = "none" | "closeRoad" | "removeBuilding";

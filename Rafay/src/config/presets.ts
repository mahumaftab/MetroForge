import type { AreaPreset } from "../types";

export const AREA_PRESETS: AreaPreset[] = [
  {
    id: "nyc",
    name: "New York — Financial District",
    country: "United States",
    center: { lat: 40.7069, lon: -74.0113 },
    radius: 1500,
  },
  {
    id: "london",
    name: "London — The City",
    country: "United Kingdom",
    center: { lat: 51.5126, lon: -0.0896 },
    radius: 1500,
  },
  {
    id: "paris",
    name: "Paris — Île de la Cité",
    country: "France",
    center: { lat: 48.8545, lon: 2.3478 },
    radius: 1400,
  },
  {
    id: "karachi",
    name: "Karachi — DHA",
    country: "Pakistan",
    center: { lat: 24.8008, lon: 67.0366 },
    radius: 2500,
  },
  {
    id: "tokyo",
    name: "Tokyo — Shinjuku",
    country: "Japan",
    center: { lat: 35.6896, lon: 139.6917 },
    radius: 1400,
  },
  {
    id: "sf",
    name: "San Francisco — Downtown",
    country: "United States",
    center: { lat: 37.7929, lon: -122.3971 },
    radius: 1500,
  },
];

export const DEFAULT_PRESET = AREA_PRESETS[0];

export const CONFIG = {
  maxBuildings: 12000,

  minRadius: 300,
  maxRadius: 4000,

  defaultBuildingHeight: 9,

  metersPerLevel: 3.2,

  overpassEndpoints: [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  ],
  nominatimEndpoint: "https://nominatim.openstreetmap.org/search",
};

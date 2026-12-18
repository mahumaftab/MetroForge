import { useMemo } from "react";
import { Billboard, Text } from "@react-three/drei";
import { useStore } from "../store/useStore";
import { polygonArea, ringCentroid } from "../lib/geo";
import type { AreaFeature } from "../types";

interface Lbl {
  key: string;
  text: string;
  pos: [number, number, number];
  size: number;
  color: string;
}

const MAX_AREA_LABELS = 18;
const MAX_BUILDING_LABELS = 16;

function areaLabels(list: AreaFeature[], y: number, size: number, color: string): Lbl[] {
  return list
    .filter((a) => a.name)
    .map((a) => ({ a, area: polygonArea(a.polygon) }))
    .sort((p, q) => q.area - p.area)
    .slice(0, MAX_AREA_LABELS)
    .map(({ a }) => {
      const [cx, cz] = ringCentroid(a.polygon);
      return {
        key: `${a.kind}-${a.id}`,
        text: a.name as string,
        pos: [cx, y, cz] as [number, number, number],
        size,
        color,
      };
    });
}

export function Labels() {
  const city = useStore((s) => s.city);
  const show = useStore((s) => s.layers.labels);

  const labels = useMemo<Lbl[]>(() => {
    if (!city) return [];
    const r = city.radius;
    const areaSize = Math.max(16, r * 0.04);
    const bldgSize = Math.max(11, r * 0.026);

    const water = areaLabels(city.water, 12, areaSize, "#a9d6f5");
    const green = areaLabels(city.green, 9, areaSize, "#c3e59e");

    const buildings = city.buildings
      .filter((b) => b.name)
      .sort((a, b) => b.area - a.area)
      .slice(0, MAX_BUILDING_LABELS)
      .map((b) => {
        const [cx, cz] = ringCentroid(b.footprint);
        return {
          key: `b-${b.id}`,
          text: b.name as string,
          pos: [cx, b.base + b.height + bldgSize, cz] as [number, number, number],
          size: bldgSize,
          color: "#f4f2ec",
        };
      });

    return [...water, ...green, ...buildings];
  }, [city]);

  if (!city || !show || labels.length === 0) return null;

  return (
    <group>
      {labels.map((l) => (
        <Billboard key={l.key} position={l.pos}>
          <Text
            fontSize={l.size}
            color={l.color}
            anchorX="center"
            anchorY="middle"
            outlineWidth={l.size * 0.07}
            outlineColor="#0b1220"
            maxWidth={l.size * 14}
          >
            {l.text}
          </Text>
        </Billboard>
      ))}
    </group>
  );
}

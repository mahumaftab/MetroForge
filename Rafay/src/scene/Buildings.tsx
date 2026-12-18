import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { useStore } from "../store/useStore";
import type { BuildingFeature } from "../types";
import { buildMergedBuildings, buildingIndexForTriangle, type RGB } from "./geometry";
import { buildingColor, sunAccessColor } from "./colors";

export function Buildings() {
  const city = useStore((s) => s.city);
  const show = useStore((s) => s.layers.buildings);
  const shadows = useStore((s) => s.layers.shadows);
  const sunExposure = useStore((s) => s.layers.sunExposure);
  const setSelection = useStore((s) => s.setSelection);

  const data = useMemo(() => {
    if (!city) return null;
    const visible = city.buildings;

    let colorFor: (b: BuildingFeature) => RGB;
    if (sunExposure) {
      const sorted = visible.map((b) => b.height).sort((a, b) => a - b);
      const denom = Math.max(sorted.length - 1, 1);
      const rank = (h: number) => {
        let lo = 0;
        let hi = sorted.length;
        while (lo < hi) {
          const m = (lo + hi) >> 1;
          if (sorted[m] < h) lo = m + 1;
          else hi = m;
        }
        return lo / denom;
      };
      colorFor = (b) => sunAccessColor(rank(b.height));
    } else {
      colorFor = (b) => buildingColor(b.height, city.stats.maxHeight);
    }

    return { merged: buildMergedBuildings(visible, colorFor), visible };
  }, [city, sunExposure]);

  if (!city || !show || !data) return null;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.faceIndex == null) return;
    e.stopPropagation();
    const idx = buildingIndexForTriangle(data.merged.triEnds, e.faceIndex);
    const b = data.visible[idx];
    if (!b) return;
    setSelection({
      kind: "building",
      id: b.id,
      name: b.name,
      height: b.height,
      base: b.base,
      area: b.area,
      estimatedHeight: b.estimatedHeight,
      tags: b.tags,
    });
  };

  return (
    <mesh
      geometry={data.merged.geometry}
      castShadow={shadows}
      receiveShadow={shadows}
      onClick={handleClick}
    >
      <meshStandardMaterial
        vertexColors
        flatShading
        roughness={0.85}
        metalness={0.02}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

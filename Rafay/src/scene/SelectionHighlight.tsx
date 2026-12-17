import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "../store/useStore";
import { buildSingleBuilding } from "./geometry";

export function SelectionHighlight() {
  const selection = useStore((s) => s.selection);
  const city = useStore((s) => s.city);

  const geometry = useMemo(() => {
    if (!selection || !city) return null;
    const b = city.buildings.find((x) => x.id === selection.id);
    return b ? buildSingleBuilding(b) : null;
  }, [selection, city]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} renderOrder={3}>
      <meshStandardMaterial
        color="#1fc6ff"
        emissive="#0c84c4"
        emissiveIntensity={0.7}
        roughness={0.4}
        transparent
        opacity={0.55}
        depthWrite={false}
        side={THREE.DoubleSide}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  );
}

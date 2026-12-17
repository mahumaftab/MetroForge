import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "../store/useStore";
import { buildAreaGeometry } from "./geometry";

const GREEN_Y = 0.03;
const WATER_Y = 0.06;

export function Water() {
  const city = useStore((s) => s.city);
  const show = useStore((s) => s.layers.water);
  const geometry = useMemo(() => (city ? buildAreaGeometry(city.water, WATER_Y) : null), [city]);
  if (!city || !show || !geometry) return null;
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial
        color="#2f6f9f"
        roughness={0.25}
        metalness={0.1}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export function Green() {
  const city = useStore((s) => s.city);
  const show = useStore((s) => s.layers.green);
  const geometry = useMemo(() => (city ? buildAreaGeometry(city.green, GREEN_Y) : null), [city]);
  if (!city || !show || !geometry) return null;
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color="#6f9f57" roughness={0.9} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  );
}

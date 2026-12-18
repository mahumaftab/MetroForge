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
        color="#245f93"
        roughness={0.14}
        metalness={0}
        transparent
        opacity={0.9}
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
      <meshStandardMaterial color="#5f9a4c" roughness={0.95} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  );
}

import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "../store/useStore";
import { buildRoadsIndexed } from "./geometry";

const ROAD_Y = 0.12;

export function Roads() {
  const city = useStore((s) => s.city);
  const show = useStore((s) => s.layers.roads);
  const shadows = useStore((s) => s.layers.shadows);

  const data = useMemo(() => (city ? buildRoadsIndexed(city.roads, ROAD_Y) : null), [city]);

  if (!city || !show || !data) return null;

  return (
    <mesh geometry={data.geometry} receiveShadow={shadows}>
      <meshStandardMaterial color="#3b404c" roughness={0.95} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  );
}

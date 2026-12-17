import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { useStore } from "../store/useStore";
import { buildRoadsIndexed, buildingIndexForTriangle } from "./geometry";

const ROAD_Y = 0.12;

export function Roads() {
  const city = useStore((s) => s.city);
  const show = useStore((s) => s.layers.roads);
  const shadows = useStore((s) => s.layers.shadows);
  const editTool = useStore((s) => s.editTool);
  const toggleRoadClosure = useStore((s) => s.toggleRoadClosure);

  const data = useMemo(() => (city ? buildRoadsIndexed(city.roads, ROAD_Y) : null), [city]);

  if (!city || !show || !data) return null;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (editTool !== "closeRoad" || e.faceIndex == null) return;
    e.stopPropagation();
    const idx = buildingIndexForTriangle(data.triEnds, e.faceIndex);
    const roadId = data.roadIds[idx];
    if (roadId != null) toggleRoadClosure(roadId);
  };

  return (
    <mesh geometry={data.geometry} receiveShadow={shadows} onClick={handleClick}>
      <meshStandardMaterial color="#3b404c" roughness={0.95} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  );
}

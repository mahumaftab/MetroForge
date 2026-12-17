import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "../store/useStore";
import { DEFAULT_PRESET } from "../config/presets";

export function Ground() {
  const city = useStore((s) => s.city);
  const radius = city?.radius ?? DEFAULT_PRESET.radius;
  const size = radius * 3.2;

  const boundary = useMemo(() => {
    const r = radius;
    const pts = [
      new THREE.Vector3(-r, 0.2, -r),
      new THREE.Vector3(r, 0.2, -r),
      new THREE.Vector3(r, 0.2, r),
      new THREE.Vector3(-r, 0.2, r),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [radius]);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#d7d3c9" roughness={1} metalness={0} />
      </mesh>

      <lineLoop geometry={boundary}>
        <lineBasicMaterial color="#9aa2b1" transparent opacity={0.65} />
      </lineLoop>
    </group>
  );
}

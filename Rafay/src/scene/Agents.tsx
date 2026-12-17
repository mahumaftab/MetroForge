import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useStore } from "../store/useStore";
import { sampleAgent, type AgentSample, type SimKind } from "../sim/simulation";

const dummy = new THREE.Object3D();
const sample: AgentSample = { x: 0, z: 0, yaw: 0, visible: false, edge: -1 };

interface Appearance {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  y: number;
}

function makeMaterial(color: string): THREE.Material {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.35,
    roughness: 0.5,
  });
}

function agentAppearance(kind: SimKind): Appearance {
  if (kind === "traffic") {
    return { geo: new THREE.BoxGeometry(4.6, 1.6, 2.1), mat: makeMaterial("#ffd23f"), y: 0.9 };
  }
  if (kind === "evacuation") {
    return { geo: new THREE.CylinderGeometry(1.1, 1.1, 3, 6), mat: makeMaterial("#ff6a3d"), y: 1.6 };
  }
  return { geo: new THREE.CylinderGeometry(1, 1, 2.8, 6), mat: makeMaterial("#20e0c6"), y: 1.5 };
}

export function Agents() {
  const sim = useStore((s) => s.sim);
  const activeModule = useStore((s) => s.activeModule);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const visible = !!sim && sim.kind === activeModule;

  const appearance = useMemo(() => (sim ? agentAppearance(sim.kind) : null), [sim?.kind]);
  const count = sim ? sim.agents.length : 0;

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (mesh) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }, [count, appearance]);

  useFrame(() => {
    const mesh = meshRef.current;
    const current = useStore.getState().sim;
    if (!mesh || !current || !visible) return;
    const t = useStore.getState().simTime;
    const y = appearance ? appearance.y : 1;
    const agents = current.agents;
    const n = Math.min(agents.length, mesh.count);
    for (let i = 0; i < n; i++) {
      sampleAgent(agents[i], t, current.loop, sample);
      dummy.position.set(sample.x, y, sample.z);
      dummy.rotation.set(0, sample.yaw, 0);
      dummy.scale.setScalar(sample.visible ? 1 : 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!sim || !appearance || !visible || count === 0) return null;

  return (
    <instancedMesh
      key={`${sim.kind}-${count}`}
      ref={meshRef}
      args={[appearance.geo, appearance.mat, count]}
      castShadow={false}
      frustumCulled={false}
    />
  );
}

import { useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useStore } from "../store/useStore";
import { DEFAULT_PRESET } from "../config/presets";
import { Ground } from "./Ground";
import { Buildings } from "./Buildings";
import { Roads } from "./Roads";
import { Green, Water } from "./Areas";
import { SunLight } from "./SunLight";
import { SelectionHighlight } from "./SelectionHighlight";
import { Agents } from "./Agents";
import { SimClock } from "./SimClock";
import { DensityHeatmap } from "./DensityHeatmap";
import { NetworkOverlay } from "./NetworkOverlay";
import { Exits } from "./Exits";
import { FloodLayer } from "./FloodLayer";

function CameraRig() {
  const city = useStore((s) => s.city);
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const radius = city?.radius ?? DEFAULT_PRESET.radius;

  useEffect(() => {
    const d = radius * 1.75;
    camera.position.set(d * 0.65, d * 0.8, d * 0.65);
    camera.near = 1;
    camera.far = radius * 14;
    camera.updateProjectionMatrix();
    if (controls.current) {
      controls.current.target.set(0, 0, 0);
      controls.current.update();
    }

  }, [city]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI * 0.49}
      minDistance={40}
      maxDistance={radius * 4.5}
    />
  );
}

export function SceneCanvas() {
  const setSelection = useStore((s) => s.setSelection);

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 50, position: [700, 850, 700], near: 1, far: 9000 }}
      onPointerMissed={() => setSelection(null)}
    >
      <SunLight />
      <Ground />
      <Green />
      <Water />
      <Roads />
      <Buildings />
      <FloodLayer />
      <DensityHeatmap />
      <NetworkOverlay />
      <Agents />
      <Exits />
      <SelectionHighlight />
      <SimClock />
      <CameraRig />
    </Canvas>
  );
}

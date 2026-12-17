import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useStore } from "../store/useStore";
import { DEFAULT_PRESET } from "../config/presets";
import { dateFromLocal, sunDirection } from "../lib/sun";
import { clamp } from "../lib/geo";
import { mixHex } from "./colors";

export function SunLight() {
  const sun = useStore((s) => s.sun);
  const city = useStore((s) => s.city);
  const shadows = useStore((s) => s.layers.shadows);
  const { scene } = useThree();
  const lightRef = useRef<THREE.DirectionalLight>(null);

  const center = city?.center ?? DEFAULT_PRESET.center;
  const radius = city?.radius ?? DEFAULT_PRESET.radius;

  const dir = useMemo(() => {
    const date = dateFromLocal(sun.year, sun.month, sun.day, sun.hour, sun.utcOffsetMinutes);
    return sunDirection(date, center.lat, center.lon);
  }, [sun.year, sun.month, sun.day, sun.hour, sun.utcOffsetMinutes, center.lat, center.lon]);

  const altitude = dir.altitude;
  const sunUp = clamp(Math.sin(Math.max(altitude, 0)), 0, 1);
  const day = sunUp;

  const dist = radius * 2.4;
  const position = useMemo<[number, number, number]>(
    () => [dir.x * dist, Math.max(dir.y, 0.05) * dist, dir.z * dist],
    [dir, dist],
  );

  const intensity = altitude > 0 ? 0.4 + sunUp * 1.6 : 0.0;
  const lightColor = useMemo(() => mixHex("#ffd49a", "#fff7ec", sunUp), [sunUp]);
  const shadowExtent = radius * 1.6;

  useEffect(() => {
    const l = lightRef.current;
    if (!l) return;
    const cam = l.shadow.camera as THREE.OrthographicCamera;
    cam.left = -shadowExtent;
    cam.right = shadowExtent;
    cam.top = shadowExtent;
    cam.bottom = -shadowExtent;
    cam.near = 1;
    cam.far = dist * 3;
    cam.updateProjectionMatrix();
  }, [shadowExtent, dist]);

  useEffect(() => {
    let sky: THREE.Color;
    if (altitude <= 0) {
      sky = new THREE.Color("#0e1524");
    } else {
      sky = new THREE.Color("#f0c79b").lerp(new THREE.Color("#aecbe6"), Math.pow(sunUp, 0.5));
    }
    scene.background = sky;
    scene.fog = new THREE.Fog(sky.clone(), radius * 2.3, radius * 4.8);
    return () => {
      scene.fog = null;
    };
  }, [altitude, sunUp, radius, scene]);

  return (
    <>
      <directionalLight
        ref={lightRef}
        position={position}
        intensity={intensity}
        color={lightColor}
        castShadow={shadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-normalBias={0.8}
      />
      <hemisphereLight args={["#bcd3ec", "#8a8277", 0.35 + day * 0.35]} />
      <ambientLight intensity={0.12 + day * 0.18} />
    </>
  );
}

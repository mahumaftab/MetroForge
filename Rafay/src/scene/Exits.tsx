import { useStore } from "../store/useStore";

export function Exits() {
  const sim = useStore((s) => s.sim);
  const activeModule = useStore((s) => s.activeModule);

  if (!sim || sim.kind !== "evacuation" || activeModule !== "evacuation") return null;

  return (
    <group>
      {sim.exits.map((e, i) => (
        <group key={i} position={[e[0], 0, e[1]]}>
          <mesh position={[0, 14, 0]}>
            <cylinderGeometry args={[1.6, 1.6, 28, 10]} />
            <meshStandardMaterial
              color="#38ff9b"
              emissive="#19c06a"
              emissiveIntensity={0.9}
              transparent
              opacity={0.55}
            />
          </mesh>
          <mesh position={[0, 0.3, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[6, 9, 24]} />
            <meshBasicMaterial color="#38ff9b" transparent opacity={0.8} side={2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

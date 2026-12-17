import { useFrame } from "@react-three/fiber";
import { useStore } from "../store/useStore";

export function SimClock() {
  useFrame((_, delta) => {
    const { playing, advanceSim } = useStore.getState();
    if (playing) advanceSim(Math.min(delta, 0.1));
  });
  return null;
}

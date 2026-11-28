import { useEffect, useRef, useState } from "react";
import { Asset } from "expo-asset";
import { Image, StyleSheet, View } from "react-native";
import { startFractal } from "../scene/fractal";
import { startCompanions, type CompanionMotion } from "../scene/companions";
import { FractalFallback } from "./FractalFallback";
import type { CompanionState } from "../scene/types";

const still = require("../../assets/lucy-companions.png");

export default function LucyScene({ variant = "characters", zoom = 0, seed = .5, angle = 0, speaking, boundary, reducedMotion }: CompanionState) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const motion = useRef<CompanionMotion>({ speaking, reducedMotion, zoom, seed, angle, lastBoundary: 0 });

  useEffect(() => {
    motion.current.speaking = speaking;
    motion.current.reducedMotion = reducedMotion;
    motion.current.zoom = zoom;
    motion.current.seed = seed;
    motion.current.angle = angle;
  }, [speaking, reducedMotion, zoom, seed, angle]);

  useEffect(() => {
    motion.current.lastBoundary = boundary ? performance.now() : 0;
  }, [boundary]);

  useEffect(() => {
    if (!host.current) return;
    try {
      const starts = { fractal: startFractal, characters: startCompanions };
      const start = starts[variant];
      const scene = start(host.current, {
        image: Asset.fromModule(still).uri,
        getState: () => motion.current,
        onReady: () => setReady(true),
        onError: () => setReady(false),
      });
      return () => scene?.stop();
    } catch {
      // The display still renders on devices without a usable WebGL context.
      setReady(false);
    }
  }, [variant]);

  return (
    <View style={variant === "characters" ? styles.scene : styles.fractal} accessible
      accessibilityLabel={variant === "fractal" ? "Three-dimensional fractal" :
        "Lucy and her orange starfish companion"}>
      {!ready && (variant === "fractal" ? <FractalFallback /> :
        <Image source={still} style={styles.still} resizeMode="contain" accessible={false} />)}
      <div aria-hidden="true" ref={host} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: "88%", height: "88%", alignSelf: "center", overflow: "hidden" },
  fractal: { width: "100%", height: "100%", overflow: "hidden" },
  still: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

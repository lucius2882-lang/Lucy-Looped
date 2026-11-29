import { useId, useState } from "react";
import { Animated, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import LucyScene from "./LucyScene";
import type { LucyMood } from "../types";

/**
 * Lucy's bubble auto-sizes to the space it is given — there is no
 * fixed point size for her anywhere in the house. The bubble measures
 * its container (onLayout) and takes the smaller of the container's
 * width and height as the disc's diameter, so she is large where a
 * page is open and fitted where it is tight: the same glass, the
 * same halo, the same fill at every size, on every screen.
 *
 * THE FIT LAW (v25, her word: "the Lucy doesn't fit to each
 * screen"): the disc is a true circle BY CONSTRUCTION, not by hope.
 * The earlier build laid the glass out with absoluteFill over the
 * container's whole rectangle and borrowed its roundness from a
 * borderRadius of min(w, h) / 2 — so any container whose aspect the
 * parent failed to guarantee (a percentage width here, an aspectRatio
 * there) turned her glass into a stadium, cropped her artwork
 * against a shape that was never a circle, and let the disc's
 * rendered box disagree with the space it was given. Now the glass
 * is an explicitly sized square — disc × disc, radius disc / 2 —
 * centered in the container, and the halo is positioned relative to
 * that disc, so halo, glass and artwork are concentric at every
 * size on every screen: the disc's bounding box is the container's
 * smaller dimension, exactly, with nothing clipped and nothing
 * spilling past it but the halo's own fade.
 *
 * What is inside the glass is only her artwork. What is behind it is
 * only the black mirror and her outline: a black gradient halo,
 * darkest just outside the rim and fading to nothing — never a hard
 * border line, never a light rim stroke, never a tint disc, never
 * gray. Those three impostors are banned by name; this component is
 * written so they cannot return.
 */
export function LucyBubble({ pulse, speaking, boundary, reducedMotion }: LucyMood & {
  pulse: Animated.Value;
}) {
  const [disc, setDisc] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const next = Math.floor(Math.min(width, height));
    if (next > 0 && next !== disc) setDisc(next);
  };
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const halo = id + "-halo";
  // The breathing pulse is accepted for the shell's shared rhythm; the
  // scene itself carries the visible motion (the living loop, the
  // speaking lean), so the bubble shell stays still and lets her move.
  void pulse;
  return (
    <View pointerEvents="none" onLayout={onLayout} style={styles.auto}>
      {disc > 0 && (
        <View style={{ width: disc, height: disc, position: "relative" }}>
          <Svg width={disc * 1.34} height={disc * 1.34} viewBox="0 0 140 140"
            style={{ position: "absolute", left: -disc * 0.17, top: -disc * 0.17 }}>
            <Defs>
              <RadialGradient id={halo} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                <Stop offset=".74" stopColor="#000000" stopOpacity={0} />
                <Stop offset=".82" stopColor="#000000" stopOpacity={.55} />
                <Stop offset=".92" stopColor="#000000" stopOpacity={.24} />
                <Stop offset="1" stopColor="#000000" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx="70" cy="70" r="69" fill={`url(#${halo})`} />
          </Svg>
          <View style={[styles.glass, { width: disc, height: disc, borderRadius: disc / 2 }]}>
            <LucyScene speaking={speaking} boundary={boundary} reducedMotion={reducedMotion} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  auto: { flex: 1, width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  glass: {
    alignItems: "center", justifyContent: "center", overflow: "hidden",
    boxShadow: "0 4px 13px rgba(0,0,0,0.42)",
  },
});

import { useId, useState } from "react";
import { Animated, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import LucyScene from "./LucyScene";
import type { LucyMood } from "../types";

/**
 * Lucy's bubble auto-sizes to the space it is given — there is no
 * fixed point size for her anywhere in the house. The bubble measures
 * its own container (onLayout) and takes the smaller of the
 * container's width and height, so she is large where a page is open
 * and fitted where it is tight: the same glass, the same halo, the
 * same fill at every size, on every screen.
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
  const [measured, setMeasured] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const next = Math.floor(Math.min(width, height));
    if (next > 0 && next !== measured) setMeasured(next);
  };
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const halo = id + "-halo";
  // The breathing pulse is accepted for the shell's shared rhythm; the
  // scene itself carries the visible motion (the living loop, the
  // speaking lean), so the bubble shell stays still and lets her move.
  void pulse;
  return (
    <View pointerEvents="none" onLayout={onLayout} style={styles.auto}>
      {measured > 0 && <>
        <Svg width={measured * 1.34} height={measured * 1.34} viewBox="0 0 140 140"
          style={{ position: "absolute", left: -measured * 0.17, top: -measured * 0.17 }}>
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
        <View style={[styles.glass, StyleSheet.absoluteFill, { borderRadius: measured / 2 }]}>
          <LucyScene speaking={speaking} boundary={boundary} reducedMotion={reducedMotion} />
        </View>
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  auto: { flex: 1, width: "100%", height: "100%" },
  glass: {
    alignItems: "center", justifyContent: "center", overflow: "hidden",
    boxShadow: "0 4px 13px rgba(0,0,0,0.42)",
  },
});

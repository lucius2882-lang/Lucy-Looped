import { useId, useState } from "react";
import { Animated, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import LucyScene from "./LucyScene";
import type { CompanionState } from "../scene/types";

/**
 * Lucy's bubble auto-sizes to the space it is given. Pass `size` only
 * where a fixed medallion is truly wanted; everywhere else the bubble
 * measures its own container (onLayout) and takes the smaller of the
 * container's width and height, so she is large where a page is open
 * and fitted where it is tight — the same glass, halo and fill at
 * every size, on every screen.
 */
export function LucyBubble({ size: fixedSize, pulse, speaking, boundary, reducedMotion }: CompanionState & {
  size?: number;
  pulse: Animated.Value;
}) {
  const [measured, setMeasured] = useState(0);
  const size = fixedSize ?? measured;
  const onLayout = fixedSize === undefined
    ? (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        const next = Math.floor(Math.min(width, height));
        if (next > 0 && next !== measured) setMeasured(next);
      }
    : undefined;
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const halo = id + "-halo";
  return (
    <View pointerEvents="none" onLayout={onLayout}
      style={fixedSize !== undefined ? { width: fixedSize, height: fixedSize } : styles.auto}>
      {size > 0 && <>
      {/* Her outline: a black gradient halo behind the glass — darkest
          just outside the bubble's rim, fading to nothing, never a hard
          border line — so the transparent bubble's edge reads against
          the mirror wherever she floats. */}
      <Svg width={size * 1.34} height={size * 1.34} viewBox="0 0 140 140"
        style={{ position: "absolute", left: -size * 0.17, top: -size * 0.17 }}>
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
      <View style={[styles.glass, StyleSheet.absoluteFill, { borderRadius: size / 2 }]}>
      {/* No backing disc and no rim ring (v22): the old light blue-gray
          transmission tint filled the whole glass behind the artwork,
          so wherever the artwork's alpha feathered or a hairline gap
          opened, the bubble read GRAY — gray flanks inside the circle
          and a pale ring at the edge. Both are gone. Behind the artwork
          there is now only the black mirror and the black gradient
          halo: the artwork meets the glass edge with nothing between,
          and the halo is the bubble's only outline treatment. */}
      <Animated.View style={[styles.caustic, {
        transform: [
          { translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, -3] }) },
          { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ["-12deg", "-7deg"] }) },
        ],
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [.22, .44] }),
      }]} />
      <LucyScene speaking={speaking} boundary={boundary} reducedMotion={reducedMotion} />
      {/* No overlay ring either (v22): the near-white rim stroke drew
          the light circle she kept seeing around the artwork. The
          artwork carries its own glass highlights; the component adds
          none at the edge. */}
      </View>
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  auto: { flex: 1, width: "100%", height: "100%" },
  glass: { alignItems: "center", justifyContent: "center", overflow: "hidden", boxShadow: "0 4px 13px rgba(0,0,0,0.42)" },
  caustic: {
    position: "absolute", left: "9%", right: "6%", bottom: "10%", height: "9%", borderRadius: 30,
    backgroundColor: "rgba(225,237,249,0.12)", boxShadow: "0 0 9px rgba(218,234,253,0.45)",
  },
});

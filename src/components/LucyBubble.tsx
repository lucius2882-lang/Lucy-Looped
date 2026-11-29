import { useId, useState } from "react";
import { Animated, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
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
  const tint = id + "-transmission";
  const rim = id + "-rim";
  const reflection = id + "-reflection";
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
      <Svg width="100%" height="100%" viewBox="0 0 120 120" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={tint} cx="49%" cy="43%" rx="61%" ry="65%">
            <Stop offset="0" stopColor="#88939F" stopOpacity={.045} />
            <Stop offset=".68" stopColor="#C4D7E3" stopOpacity={.06} />
            <Stop offset=".89" stopColor="#CFDCE2" stopOpacity={.17} />
            <Stop offset=".985" stopColor="#E3EEF2" stopOpacity={.40} />
            <Stop offset="1" stopColor="#F0F8FF" stopOpacity={.27} />
          </RadialGradient>
        </Defs>
        <Circle cx="60" cy="60" r="59.1" fill={`url(#${tint})`} />
      </Svg>
      <Animated.View style={[styles.caustic, {
        transform: [
          { translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, -3] }) },
          { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ["-12deg", "-7deg"] }) },
        ],
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [.22, .44] }),
      }]} />
      <LucyScene speaking={speaking} boundary={boundary} reducedMotion={reducedMotion} />
      <Svg width="100%" height="100%" viewBox="0 0 120 120" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={rim} x1="12%" y1="7%" x2="86%" y2="94%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={.92} />
            <Stop offset=".32" stopColor="#E3EAF0" stopOpacity={.32} />
            <Stop offset=".60" stopColor="#D1DCE9" stopOpacity={.14} />
            <Stop offset=".84" stopColor="#ECF4F8" stopOpacity={.8} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={.47} />
          </LinearGradient>
          <LinearGradient id={reflection} x1="8%" x2="91%" y1="45%" y2="63%">
            <Stop offset="0" stopColor="#F0F5FF" stopOpacity={0} />
            <Stop offset=".35" stopColor="#FFFFFF" stopOpacity={.57} />
            <Stop offset=".69" stopColor="#FFFFFF" stopOpacity={.83} />
            <Stop offset="1" stopColor="#E2E9EE" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Circle cx="60" cy="60" r="59" fill="none" stroke={`url(#${rim})`} strokeWidth="1.05" />
        <Path d="M12 39C21 19 38 10 59 10C50 13 40 17 32 23C24 29 17 38 12 39Z"
          fill={`url(#${reflection})`} />
        <Path d="M63 115C86 113 100 103 109 90" fill="none" stroke={`url(#${rim})`} strokeWidth="1.35" strokeLinecap="round" />
        <Ellipse cx="53" cy="112" rx="21" ry="2.8" fill={`url(#${reflection})`} opacity={.4} />
      </Svg>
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

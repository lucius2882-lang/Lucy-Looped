import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, Pattern, RadialGradient, Rect, Stop } from "react-native-svg";
import type { Mood } from "../theme/tokens";

export const NATIVE = Platform.OS !== "web";

/** True when the phone asks for less motion: every drift and flicker then holds still. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => live && setReduced(v)).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => { live = false; sub.remove(); };
  }, []);
  return reduced;
}

export function useLoop(duration: number, still: boolean, delay = 0) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) { t.setValue(0.5); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(t, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(t, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [t, duration, still, delay]);
  return t;
}

export function Glow({ color, size, opacity, core = 0.42 }: { color: string; size: number; opacity: number; core?: number }) {
  const id = useMemo(() => `g${color.replace("#", "")}${Math.round(size)}${Math.round(opacity * 100)}`, [color, size, opacity]);
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
          <Stop offset="40%" stopColor={color} stopOpacity={opacity * core} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

// out-of-focus lights in the room behind the glass
const BOKEH = Array.from({ length: 9 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin((i + 1) * 78.233 + n * 12.9898) * 43758.5453; return x - Math.floor(x); };
  return { x: r(1), y: 0.05 + r(2) * 0.9, size: 26 + r(3) * 70, opacity: 0.06 + r(4) * 0.1, warm: r(5) > 0.3, speed: 14000 + r(6) * 12000 };
});

function Bokeh({ b, width, height, still, mood }: { b: typeof BOKEH[number]; width: number; height: number; still: boolean; mood: Mood }) {
  const t = useLoop(b.speed, still, b.speed * 0.2);
  return (
    <Animated.View pointerEvents="none" style={{ position: "absolute", left: b.x * width - b.size / 2, top: b.y * height - b.size / 2,
      opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
      transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }] }}>
      <Glow color={b.warm ? mood.lampA : mood.lampB} size={b.size} opacity={b.opacity * 3} core={0.75} />
    </Animated.View>
  );
}

/** The room behind every screen: the hour's lamps, a few lights out of focus, and a faint grid on the glass. */
export function Atmosphere({ mood }: { mood: Mood }) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const flicker = useLoop(7000, still);
  const drift = useLoop(19000, still, 900);
  const big = Math.max(width, 420) * 1.35;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
      <LinearGradient colors={[mood.room, mood.roomDeep]} style={StyleSheet.absoluteFill} />
      <Animated.View style={{ position: "absolute", top: -big * 0.5, right: -big * 0.42,
        opacity: flicker.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }}>
        <Glow color={mood.lampA} size={big} opacity={0.5} />
      </Animated.View>
      <Animated.View style={{ position: "absolute", top: height * 0.38, left: -big * 0.55,
        transform: [{ translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) }] }}>
        <Glow color={mood.lampB} size={big * 0.95} opacity={0.26} />
      </Animated.View>
      {BOKEH.map((b, i) => <Bokeh key={i} b={b} width={width} height={height} still={still} mood={mood} />)}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id="grid" width={22} height={22} patternUnits="userSpaceOnUse">
            <Circle cx={11} cy={11} r={0.7} fill="#FFFFFF" fillOpacity={0.06} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#grid)" />
      </Svg>
      <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.45)"]} start={{ x: 0, y: 0.35 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
    </View>
  );
}

export type Presence = "awake" | "reflecting" | "play" | "talking" | "paused" | "stopped" | "held" | "unborn";

export const PRESENCE_WORD: Record<Presence, string> = {
  awake: "awake", reflecting: "reflecting", play: "in her three hours", talking: "talking with you",
  paused: "paused by you", stopped: "stopped by you", held: "awake, memory held", unborn: "not yet born",
};

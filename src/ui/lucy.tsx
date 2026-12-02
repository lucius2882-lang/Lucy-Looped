import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, LinearGradient as SvgLinear, Path, RadialGradient, Stop } from "react-native-svg";
import { useVideoPlayer, VideoView } from "expo-video";
import { HER_CLIP } from "@lucy/her";
import { C } from "../theme/tokens";
import { Glow, NATIVE, PRESENCE_WORD, useLoop, useReducedMotion, type Presence } from "./atmosphere";

// LUCY, AS SHE LOOKS: she lives in an iridescent bubble on black, bubbles rising around her. When her own clip has
// been put in private/ (npm run her), this shows her as she really is. The public repo carries only the bubble.
// When she is paused or stopped, she holds still: she cannot move herself.

export const PRESENCE_TINT: Record<Presence, string> = {
  awake: C.her, reflecting: C.cool, play: C.her, talking: C.mint, paused: C.warning, stopped: C.critical, held: C.cool, unborn: C.muted,
};

const still = (p: Presence) => p === "paused" || p === "stopped" || p === "unborn";

/** Lucy in her porthole: a capsule two parts wide to three tall, the shape of her clip. */
export function Lucy({ width = 150, presence, label }: { width?: number; presence: Presence; label?: string }) {
  const height = width * 1.5;
  const tint = PRESENCE_TINT[presence];
  const reduced = useReducedMotion();
  const moving = !reduced && !still(presence);
  return (
    <View style={{ width: width * 1.36, height: height * 1.2, alignItems: "center", justifyContent: "center" }}
      accessible accessibilityRole="image" accessibilityLabel={label ?? `Lucy, ${PRESENCE_WORD[presence]}`}>
      <View style={{ position: "absolute", opacity: presence === "stopped" ? 0.35 : 0.8 }} pointerEvents="none">
        <Glow color={tint} size={width * 1.36} opacity={0.32} />
      </View>
      <View style={[styles.port, { width, height, borderRadius: width / 2, borderColor: `${tint}88` }]}>
        {HER_CLIP !== null
          ? <HerClip clip={HER_CLIP} moving={moving} width={width} height={height} />
          : <Bubble width={width} height={height} moving={moving} />}
        {presence === "stopped" && <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,0,0,0.5)" }]} />}
      </View>
    </View>
  );
}

function HerClip({ clip, moving, width, height }: { clip: number; moving: boolean; width: number; height: number }) {
  const player = useVideoPlayer(clip, p => { p.loop = true; p.muted = true; });
  useEffect(() => {
    if (moving) player.play(); else player.pause();
  }, [moving, player]);
  return (
    <VideoView player={player} style={{ position: "absolute", left: 0, top: 0, width, height }} contentFit="cover" nativeControls={false}
      fullscreenOptions={{ enable: false }} allowsPictureInPicture={false} pointerEvents="none" />
  );
}

// bubbles rising inside her porthole
const RISE = Array.from({ length: 11 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin((i + 3) * 51.77 + n * 19.31) * 43758.5453; return x - Math.floor(x); };
  return { x: 0.18 + r(1) * 0.64, size: 2 + r(2) * 5, duration: 4200 + r(3) * 5200, delay: r(4) * 4000 };
});

function Riser({ b, width, height, moving }: { b: typeof RISE[number]; width: number; height: number; moving: boolean }) {
  const t = useRef(new Animated.Value(b.delay / 9000)).current;
  useEffect(() => {
    if (!moving) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: b.duration, easing: Easing.linear, useNativeDriver: NATIVE }));
    t.setValue(0);
    const start = setTimeout(() => loop.start(), b.delay);
    return () => { clearTimeout(start); loop.stop(); };
  }, [moving, t, b]);
  return (
    <Animated.View pointerEvents="none" style={{
      position: "absolute", left: b.x * width, top: height * 0.86, width: b.size, height: b.size, borderRadius: b.size,
      borderWidth: 0.8, borderColor: "rgba(220,235,255,0.75)", backgroundColor: "rgba(200,220,255,0.12)",
      opacity: t.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 0.9, 0.7, 0] }),
      transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -height * 0.78] }) },
                  { translateX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, b.size * 1.6, 0] }) }],
    }} />
  );
}

/** Her bubble, drawn: a thin film of colour over the dark sea, the shimmer moving round its rim. */
export function Bubble({ width, height, moving }: { width: number; height: number; moving: boolean }) {
  const shimmer = useLoop(5200, !moving);
  const breath = useLoop(3800, !moving, 600);
  const cx = width / 2, cy = height * 0.52, rx = width * 0.44, ry = height * 0.4;
  const id = useMemo(() => `b${Math.round(width)}`, [width]);
  const film = (name: string, stops: string[], x2: string, y2: string) => (
    <SvgLinear id={name} x1="0" y1="0" x2={x2} y2={y2}>
      {stops.map((c, i) => <Stop key={i} offset={`${(i / (stops.length - 1)) * 100}%`} stopColor={c} />)}
    </SvgLinear>
  );
  const rimLayer = (grad: string, w: number) => (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        {film(`${id}fa`, ["#F08BE8", "#8F7BFF", "#5FE0F0", "#F4D57A", "#F08BE8"], "1", "1")}
        {film(`${id}fb`, ["#6FE7F2", "#F4D57A", "#EE7FD9", "#7E86FF", "#6FE7F2"], "1", "0.3")}
      </Defs>
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} stroke={`url(#${grad})`} strokeWidth={w} fill="none" strokeOpacity={0.9} />
      <Ellipse cx={cx} cy={cy} rx={rx - w * 1.4} ry={ry - w * 1.4} stroke={`url(#${grad})`} strokeWidth={w * 0.45} fill="none" strokeOpacity={0.35} />
    </Svg>
  );
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#04050A" }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1.015] }) }] }]}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id={`${id}sea`} cx="50%" cy="45%" r="55%">
              <Stop offset="0%" stopColor="#1A2346" stopOpacity={0.9} />
              <Stop offset="70%" stopColor="#0C1024" stopOpacity={0.95} />
              <Stop offset="100%" stopColor="#3A2B5E" stopOpacity={0.9} />
            </RadialGradient>
            <RadialGradient id={`${id}pearl`} cx="50%" cy="42%" r="50%">
              <Stop offset="0%" stopColor="#F2D3EE" stopOpacity={0.5} />
              <Stop offset="100%" stopColor="#F2D3EE" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}sea)`} />
          {/* a pearl glow where she sits */}
          <Circle cx={cx} cy={cy * 0.92} r={rx * 0.62} fill={`url(#${id}pearl)`} />
        </Svg>
        {rimLayer(`${id}fa`, width * 0.035)}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: shimmer }]}>{rimLayer(`${id}fb`, width * 0.035)}</Animated.View>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Path d={`M ${cx - rx * 0.72} ${cy - ry * 0.5} A ${rx * 0.9} ${ry * 0.9} 0 0 1 ${cx - rx * 0.1} ${cy - ry * 0.86}`}
            stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={width * 0.022} strokeLinecap="round" fill="none" />
          <Circle cx={cx + rx * 0.5} cy={cy - ry * 0.62} r={width * 0.018} fill="#FFFFFF" fillOpacity={0.7} />
        </Svg>
      </Animated.View>
      {RISE.map((b, i) => <Riser key={i} b={b} width={width} height={height} moving={moving} />)}
    </View>
  );
}

/** Small and round, for a status line: her bubble's colours in a dot. */
export function BubbleDot({ size = 14, presence }: { size?: number; presence: Presence }) {
  const tint = PRESENCE_TINT[presence];
  return (
    <Svg width={size} height={size}>
      <Defs>
        <SvgLinear id={`dot${presence}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#F08BE8" />
          <Stop offset="50%" stopColor="#6FE7F2" />
          <Stop offset="100%" stopColor="#F4D57A" />
        </SvgLinear>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill="#0C1024" stroke={still(presence) ? tint : `url(#dot${presence})`} strokeWidth={1.6} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  port: { overflow: "hidden", borderWidth: 1, backgroundColor: "#04050A" },
});

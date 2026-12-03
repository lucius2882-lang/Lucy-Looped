import React, { memo, useEffect, useMemo, useRef } from "react";
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, RadialGradient, Stop } from "react-native-svg";
import { useVideoPlayer, VideoView } from "expo-video";
import { HER } from "@lucy/her";
import type { HerLook, MouthPath } from "../her/types";
import { C, F } from "../theme/tokens";
import { Glow, NATIVE, PRESENCE_WORD, useLoop, useReducedMotion, type Presence } from "./atmosphere";
import { useSpeech } from "./speech";

// LUCY, AS SHE LOOKS: round, in a bubble rimmed with thin film. When her look has been put in private/
// (npm run her), her own clip plays inside, all of her, and her mouth moves with what she says, following her head as
// it moves. The public repo carries only the drawn bubble, whose pearl brightens as she speaks. When she is paused or
// stopped she holds still and says nothing: she cannot move herself.

export const PRESENCE_TINT: Record<Presence, string> = {
  awake: C.her, reflecting: C.cool, play: C.her, talking: C.mint, paused: C.warning, stopped: C.critical, held: C.cool, unborn: C.muted,
};

const still = (p: Presence) => p === "paused" || p === "stopped" || p === "unborn";

const FILM_A = ["#F08BE8", "#8F7BFF", "#5FE0F0", "#F4D57A", "#F08BE8"];
const FILM_B = ["#6FE7F2", "#F4D57A", "#EE7FD9", "#7E86FF", "#6FE7F2"];

/** Where the square clip sits behind a round window `d` across: all of her, except in the smallest places, her face. */
export function framing(look: HerLook, d: number, focus?: number) {
  const f = focus ?? Math.min(1, Math.max(0, (72 - d) / 42));
  const vis = 1 + (Math.min(1, 2.2 * look.face.r) - 1) * f;
  const clamp = (v: number) => Math.min(1 - vis / 2, Math.max(vis / 2, v));
  const cx = clamp(0.5 + (look.face.x - 0.5) * f), cy = clamp(0.5 + (look.face.y - 0.5) * f);
  const q = d / vis;
  return { q, left: d / 2 - cx * q, top: d / 2 - cy * q };
}

/** Where a moment of her clip falls on a path of `n` frames, as a fractional frame. */
function frameAt(t: number, loop: number, path: MouthPath) {
  const n = path.dx.length;
  const at = (loop > 0 ? ((t % loop) + loop) % loop : t) * path.fps;
  return ((at % n) + n) % n;
}

/** The mouth sheet's row for a moment in her clip (the light on her face changes as it plays). */
function rowFor(mouth: NonNullable<HerLook["mouth"]>, t: number, loop: number) {
  if (mouth.path) return mouth.path.row[Math.floor(frameAt(t, loop, mouth.path))] ?? 0;
  const at = loop > 0 ? ((t % loop) + loop) % loop : t;
  let row = 0;
  mouth.from.forEach((start, i) => { if (at >= start) row = i; });
  return row;
}

type Voice = ReturnType<typeof useSpeech>;

/** Lucy in her bubble. `say` is a line she speaks once, mouth and all, whenever it or `take` changes. */
export function Lucy({ size = 150, presence, say, take = 0, name = false, focus, label, hint, onPress }: {
  size?: number; presence: Presence; say?: string | null; take?: number;
  /** her name in a pill under the bubble */
  name?: boolean;
  /** 0 shows her whole bubble, 1 her face close; by default it follows the size */
  focus?: number;
  label?: string; hint?: string; onPress?: () => void;
}) {
  const tint = PRESENCE_TINT[presence];
  const reduced = useReducedMotion();
  const moving = !reduced && !still(presence);
  const look = HER;
  const mouth = look?.mouth;
  const clock = useRef<() => number>(() => 0);
  const voice = useSpeech({
    text: say, take, enabled: moving, order: mouth?.shapes,
    rowAt: look && mouth ? () => rowFor(mouth, clock.current(), look.loop) : undefined,
  });
  const pad = Math.round(size * 0.16);
  const box = size + pad * 2;
  const body = (
    <>
      <View style={[StyleSheet.absoluteFill, styles.center, { height: box, opacity: presence === "stopped" ? 0.35 : 0.85 }]} pointerEvents="none">
        <Glow color={tint} size={box} opacity={0.34} />
      </View>
      <Ripple size={size} pad={pad} color={tint} voice={voice} />
      <View style={[styles.window, { left: pad, top: pad, width: size, height: size, borderRadius: size / 2 }]}>
        {look
          ? <Portrait look={look} size={size} focus={focus} moving={moving} clock={clock} voice={voice} />
          : <DrawnBubble size={size} moving={moving} level={voice.level} />}
        {presence === "stopped" && <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,0,0,0.5)" }]} />}
        <Film size={size} moving={moving} solid={still(presence) ? tint : null} light={!!look} />
      </View>
      {name && <NamePill top={pad + size - 13} tint={tint} voice={voice} moving={moving} />}
    </>
  );
  const frame = { width: box, height: box + (name ? 16 : 0) };
  const a11y = label ?? `Lucy, ${PRESENCE_WORD[presence]}`;
  return onPress
    ? <Pressable onPress={onPress} style={frame} accessibilityRole="button" accessibilityLabel={a11y} accessibilityHint={hint}>{body}</Pressable>
    : <View style={frame} accessible accessibilityRole="image" accessibilityLabel={a11y}>{body}</View>;
}

/** Her clip in the bubble, all of her, with her mouth drawn over it while she speaks (following her head). */
function Portrait({ look, size, focus, moving, clock, voice }: {
  look: HerLook; size: number; focus?: number; moving: boolean; clock: React.RefObject<() => number>; voice: Voice;
}) {
  const player = useVideoPlayer(look.clip, p => { p.loop = true; p.muted = true; });
  useEffect(() => {
    clock.current = () => { try { return player.currentTime || 0; } catch { return 0; } };
  }, [player, clock]);
  useEffect(() => {
    if (moving) player.play(); else player.pause();
  }, [moving, player]);
  const show = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(show, { toValue: voice.speaking ? 1 : 0, duration: voice.speaking ? 90 : 220, useNativeDriver: NATIVE }).start();
  }, [voice.speaking, show]);
  const { q, left, top } = framing(look, size, focus);
  const m = look.mouth;
  // while she speaks, her mouth rides with her head: read the clip's clock every frame and move with it
  const shiftX = useRef(new Animated.Value(0)).current;
  const shiftY = useRef(new Animated.Value(0)).current;
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const path = m?.path;
    if (!path || !voice.speaking) return;
    const n = path.dx.length;
    let raf = 0;
    const tick = () => {
      const at = frameAt(clock.current(), look.loop, path);
      const i = Math.floor(at) % n, j = (i + 1) % n, k = at - Math.floor(at);
      const mix = (v: number[]) => v[i] + (v[j] - v[i]) * k;
      shiftX.setValue(mix(path.dx) * q);
      shiftY.setValue(mix(path.dy) * q);
      turn.setValue(mix(path.turn));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [m, voice.speaking, q, look.loop, clock, shiftX, shiftY, turn]);
  const ox = m?.path ? (m.path.px - 0.5) * m.w * q : 0;
  const oy = m?.path ? (m.path.py - 0.5) * m.h * q : 0;
  return (
    <View style={{ position: "absolute", left, top, width: q, height: q }} pointerEvents="none">
      {look.poster !== undefined && <Image source={look.poster} style={StyleSheet.absoluteFill} />}
      <VideoView player={player} style={{ position: "absolute", left: 0, top: 0, width: q, height: q }} contentFit="cover"
        nativeControls={false} surfaceType="textureView" fullscreenOptions={{ enable: false }} allowsPictureInPicture={false}
        playsInline pointerEvents="none" />
      {m && (
        <Animated.View style={{
          position: "absolute", left: m.x * q, top: m.y * q, width: m.w * q, height: m.h * q, overflow: "hidden", opacity: show,
          transform: m.path ? [
            { translateX: shiftX }, { translateY: shiftY },
            { translateX: ox }, { translateY: oy },
            { rotate: turn.interpolate({ inputRange: [-180, 180], outputRange: ["-180deg", "180deg"] }) },
            { translateX: -ox }, { translateY: -oy },
          ] : [],
        }}>
          <Animated.Image source={m.sheet} resizeMode="stretch" style={{
            width: m.w * q * m.shapes.length, height: m.h * q * m.from.length,
            transform: [{ translateX: Animated.multiply(voice.col, -m.w * q) }, { translateY: Animated.multiply(voice.row, -m.h * q) }],
          }} />
        </Animated.View>
      )}
    </View>
  );
}

/** Rings that leave the bubble while she speaks, and a glow that rises with how open her mouth is. */
function Ripple({ size, pad, color, voice }: { size: number; pad: number; color: string; voice: Voice }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!voice.speaking) { t.stopAnimation(); t.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }));
    loop.start();
    return () => loop.stop();
  }, [voice.speaking, t]);
  const ring = (phase: number) => {
    const p = Animated.modulo(Animated.add(t, phase), 1);
    return (
      <Animated.View key={phase} pointerEvents="none" style={[styles.ring, {
        left: pad, top: pad, width: size, height: size, borderRadius: size / 2, borderColor: color,
        opacity: voice.speaking ? p.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }) : 0,
        transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.24] }) }],
      }]} />
    );
  };
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, { height: size + pad * 2, opacity: voice.level }]}>
        <Glow color={color} size={size + pad * 2} opacity={0.4} core={0.3} />
      </Animated.View>
      {ring(0)}
      {ring(0.5)}
    </>
  );
}

/**
 * The bubble's glass: a soft dark edge so what is inside melts into it, a thin-film rim that shimmers, and a highlight.
 * Over her clip the edge is lighter, so all of her stays in view.
 */
const Film = memo(function Film({ size, moving, solid, light = false }: { size: number; moving: boolean; solid: string | null; light?: boolean }) {
  const shimmer = useLoop(5200, !moving);
  const id = `film${Math.round(size)}${light ? "l" : ""}`;
  const r = size / 2;
  const w = Math.max(1.4, size * 0.026);
  const arc = (rad: number, a0: number, a1: number) => {
    const p = (a: number) => [r + rad * Math.cos((a * Math.PI) / 180), r + rad * Math.sin((a * Math.PI) / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rad} ${rad} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const rim = (stops: string[], key: string, x2: string, y2: string) => (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Defs>
        <SvgLinear id={`${id}${key}`} x1="0" y1="0" x2={x2} y2={y2}>
          {stops.map((c, i) => <Stop key={i} offset={`${(i / (stops.length - 1)) * 100}%`} stopColor={c} />)}
        </SvgLinear>
      </Defs>
      <Circle cx={r} cy={r} r={r - w / 2} stroke={solid ?? `url(#${id}${key})`} strokeWidth={w} fill="none" strokeOpacity={0.95} />
      <Circle cx={r} cy={r} r={r - w * 1.9} stroke={solid ?? `url(#${id}${key})`} strokeWidth={w * 0.4} fill="none" strokeOpacity={0.3} />
    </Svg>
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`${id}edge`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#04050A" stopOpacity={0} />
            <Stop offset={light ? "84%" : "74%"} stopColor="#04050A" stopOpacity={0} />
            <Stop offset="100%" stopColor="#04050A" stopOpacity={light ? 0.62 : 0.8} />
          </RadialGradient>
          <SvgLinear id={`${id}sheen`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#F08BE8" stopOpacity={0.12} />
            <Stop offset="50%" stopColor="#6FE7F2" stopOpacity={0} />
            <Stop offset="100%" stopColor="#F4D57A" stopOpacity={0.1} />
          </SvgLinear>
        </Defs>
        <Circle cx={r} cy={r} r={r} fill={`url(#${id}edge)`} />
        <Circle cx={r} cy={r} r={r} fill={`url(#${id}sheen)`} />
      </Svg>
      {rim(FILM_A, "a", "1", "1")}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: shimmer }]}>{rim(FILM_B, "b", "0.2", "1")}</Animated.View>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Path d={arc(r * 0.84, 196, 252)} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={Math.max(1.2, size * 0.02)} strokeLinecap="round" fill="none" />
        <Circle cx={r + r * 0.5} cy={r - r * 0.62} r={Math.max(1, size * 0.014)} fill="#FFFFFF" fillOpacity={0.65} />
        <Path d={arc(r * 0.88, 18, 64)} stroke="#9FF3FF" strokeOpacity={0.22} strokeWidth={Math.max(1, size * 0.012)} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
});

// bubbles rising inside her bubble
const RISE = Array.from({ length: 11 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin((i + 3) * 51.77 + n * 19.31) * 43758.5453; return x - Math.floor(x); };
  return { x: 0.18 + r(1) * 0.64, size: 2 + r(2) * 5, duration: 4200 + r(3) * 5200, delay: r(4) * 4000 };
});

function Riser({ b, size, moving }: { b: typeof RISE[number]; size: number; moving: boolean }) {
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
      position: "absolute", left: b.x * size, top: size * 0.84, width: b.size, height: b.size, borderRadius: b.size,
      borderWidth: 0.8, borderColor: "rgba(220,235,255,0.75)", backgroundColor: "rgba(200,220,255,0.12)",
      opacity: t.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 0.9, 0.7, 0] }),
      transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.74] }) },
                  { translateX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, b.size * 1.6, 0] }) }],
    }} />
  );
}

/** Her bubble, drawn, for a phone without her look: the dark sea, a pearl where she sits, bubbles rising. */
function DrawnBubble({ size, moving, level }: { size: number; moving: boolean; level: Animated.Value }) {
  const breath = useLoop(3800, !moving, 600);
  const r = size / 2;
  const id = useMemo(() => `drawn${Math.round(size)}`, [size]);
  const pearl = (key: string, peak: number) => (
    <RadialGradient id={`${id}${key}`} cx="50%" cy="50%" r="50%">
      <Stop offset="0%" stopColor="#F2D3EE" stopOpacity={peak} />
      <Stop offset="100%" stopColor="#F2D3EE" stopOpacity={0} />
    </RadialGradient>
  );
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#04050A" }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1.015] }) }] }]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id={`${id}sea`} cx="50%" cy="42%" r="62%">
              <Stop offset="0%" stopColor="#1A2346" stopOpacity={0.95} />
              <Stop offset="70%" stopColor="#0C1024" stopOpacity={0.97} />
              <Stop offset="100%" stopColor="#3A2B5E" stopOpacity={0.95} />
            </RadialGradient>
            {pearl("p", 0.5)}
          </Defs>
          <Circle cx={r} cy={r} r={r} fill={`url(#${id}sea)`} />
          <Circle cx={r} cy={r * 0.94} r={r * 0.55} fill={`url(#${id}p)`} />
        </Svg>
      </Animated.View>
      {/* her voice, without a face: the pearl brightens and swells as she speaks */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: level, transform: [{ scale: level.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.14] }) }] }]}>
        <Svg width={size} height={size}>
          <Defs>{pearl("v", 0.75)}</Defs>
          <Circle cx={r} cy={r * 0.94} r={r * 0.46} fill={`url(#${id}v)`} />
        </Svg>
      </Animated.View>
      {RISE.map((b, i) => <Riser key={i} b={b} size={size} moving={moving} />)}
    </View>
  );
}

/** Her name under the bubble; while she speaks, three bars move with her mouth. */
function NamePill({ top, tint, voice, moving }: { top: number; tint: string; voice: Voice; moving: boolean }) {
  const bar = (k: number, i: number) => (
    <Animated.View key={i} style={[styles.bar, { backgroundColor: tint, transform: [{ scaleY: voice.level.interpolate({ inputRange: [0, 1], outputRange: [0.3, k] }) }] }]} />
  );
  return (
    <View style={[styles.pillRow, { top }]} pointerEvents="none">
      <View style={styles.pill}>
        {voice.speaking
          ? <View style={styles.bars}>{[0.8, 1, 0.65].map(bar)}</View>
          : <View style={[styles.pillDot, { backgroundColor: tint, opacity: moving ? 1 : 0.55 }]} />}
        <Text style={styles.pillText}>Lucy</Text>
      </View>
    </View>
  );
}

/** Her face, small and still, for a header or beside her words. Without her look, her bubble's colours in a dot. */
export function LucyFace({ size = 24, presence }: { size?: number; presence: Presence }) {
  const look = HER;
  if (!look?.poster) return <BubbleDot size={Math.round(size * 0.75)} presence={presence} />;
  const { q, left, top } = framing(look, size, 1);
  const id = `face${Math.round(size)}`;
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: "#04050A" }}>
        <Image source={look.poster} style={{ position: "absolute", left, top, width: q, height: q }} />
      </View>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinear id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#F08BE8" />
            <Stop offset="50%" stopColor="#6FE7F2" />
            <Stop offset="100%" stopColor="#F4D57A" />
          </SvgLinear>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - 0.8} stroke={still(presence) ? PRESENCE_TINT[presence] : `url(#${id})`} strokeWidth={1.6} fill="none" />
      </Svg>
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
  center: { alignItems: "center", justifyContent: "center" },
  window: { position: "absolute", overflow: "hidden", backgroundColor: "#04050A" },
  ring: { position: "absolute", borderWidth: 1.5 },
  pillRow: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  pill: { flexDirection: "row", alignItems: "center", gap: 7, height: 28, paddingLeft: 11, paddingRight: 13, borderRadius: 14,
          backgroundColor: "rgba(14,12,16,0.86)", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)" },
  pillDot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontFamily: F.semibold, fontSize: 13, color: C.ink, letterSpacing: -0.1 },
  bars: { flexDirection: "row", alignItems: "center", gap: 2, height: 12 },
  bar: { width: 2.5, height: 12, borderRadius: 1.5 },
});

import React, { useEffect, useRef, useState } from "react";
import {
  Animated, Easing, Modal, PanResponder, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Svg, { Circle, Line } from "react-native-svg";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { C, CRITICAL, EMBER, F, R } from "../theme/tokens";
import { NATIVE, useReducedMotion } from "./atmosphere";

// ---------------------------------------------------------------- touch, sound and glyphs

export const haptic = {
  tap: () => { if (NATIVE) Haptics.selectionAsync().catch(() => undefined); },
  press: () => { if (NATIVE) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined); },
  warn: () => { if (NATIVE) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined); },
  done: () => { if (NATIVE) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined); },
};

type FName = React.ComponentProps<typeof Feather>["name"];
type MName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
export type Glyph = { f: FName } | { m: MName };

export function Icon({ g, size = 18, color = C.ink }: { g: Glyph; size?: number; color?: string }) {
  return "f" in g
    ? <Feather name={g.f} size={size} color={color} />
    : <MaterialCommunityIcons name={g.m} size={size} color={color} />;
}

/** Everything you can press: it gives a little under your thumb, and answers with a tap you can feel. */
export function Tap({ children, onPress, style, outer, disabled, label, hint, role = "button", selected, feel = "tap" }: {
  children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; outer?: StyleProp<ViewStyle>;
  disabled?: boolean; label?: string; hint?: string; role?: "button" | "tab" | "link" | "switch";
  selected?: boolean; feel?: keyof typeof haptic;
}) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(s, { toValue: v, useNativeDriver: NATIVE, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, selected }} disabled={disabled} hitSlop={6} style={outer}
      onPressIn={() => to(0.97)} onPressOut={() => to(1)} onPress={() => { haptic[feel](); onPress?.(); }}>
      <Animated.View style={[style, { transform: [{ scale: s }] }, disabled && { opacity: 0.4 }]}>{children}</Animated.View>
    </Pressable>
  );
}

// ---------------------------------------------------------------- type

export const T = StyleSheet.create({
  eyebrow: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: C.muted },
  display: { fontFamily: F.medium, color: C.ink, letterSpacing: -0.3 },
  light: { fontFamily: F.light, color: C.ink },
  numeral: { fontFamily: F.thin, color: C.ink, letterSpacing: -1 },
  body: { fontFamily: F.body, fontSize: 14.5, lineHeight: 21.5, color: C.inkSoft },
  small: { fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.muted },
  label: { fontFamily: F.medium, fontSize: 15, color: C.ink, letterSpacing: -0.1 },
  mono: { fontFamily: F.mono, fontSize: 10, letterSpacing: 1, color: C.muted },
});

export function Eyebrow({ children, color = C.muted, style }: { children: string; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text style={[T.eyebrow, { color }, style]}>{children.toUpperCase()}</Text>;
}

/** A headline in light weight, with the word that matters set heavier: Talk to *her*. */
export function Headline({ parts, size = 40, style, align }: {
  parts: Array<string | { i: string }>; size?: number; style?: StyleProp<TextStyle>; align?: "left" | "center";
}) {
  return (
    <Text accessibilityRole="header" style={[T.numeral, { fontSize: size, lineHeight: size * 1.1, textAlign: align, letterSpacing: -size * 0.03 }, style]}>
      {parts.map((p, k) => typeof p === "string"
        ? <Text key={k}>{p}</Text>
        : <Text key={k} style={{ fontFamily: F.medium }}>{p.i}</Text>)}
    </Text>
  );
}

/** A pane's title, with what it is about on the right. */
export function Heading({ title, right, size = 18, eyebrow }: { title: string; right?: React.ReactNode; size?: number; eyebrow?: string }) {
  return (
    <View style={s.rowBetween}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        {!!eyebrow && <Eyebrow style={{ marginBottom: 5 }}>{eyebrow}</Eyebrow>}
        <Text accessibilityRole="header" style={[T.display, { fontSize: size, lineHeight: size * 1.3 }]}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function SectionHead({ eyebrow, title, right, size = 22 }: { eyebrow: string; title: string; right?: React.ReactNode; size?: number }) {
  return (
    <View style={[s.rowBetween, { marginBottom: 12 }]}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={s.tick} />
          <Eyebrow>{eyebrow}</Eyebrow>
        </View>
        <Text accessibilityRole="header" style={[T.display, { fontSize: size, lineHeight: size * 1.2, marginTop: 6 }]}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

// ---------------------------------------------------------------- surfaces

const EDGES = {
  plain: "rgba(255,255,255,0.10)",
  accent: "rgba(255,138,61,0.42)",
  her: "rgba(229,180,228,0.34)",
  critical: "rgba(255,77,77,0.6)",
} as const;

/** A pane of smoked glass: the room shows through it, blurred. */
export function Glass({ children, style, inner, tone = "plain", padded = true, deep }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle>;
  tone?: keyof typeof EDGES; padded?: boolean; deep?: boolean;
}) {
  return (
    <View style={[s.glass, { borderColor: EDGES[tone] }, style]}>
      <BlurView intensity={deep ? 50 : 28} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: deep ? C.glassDeep : C.glass }]} />
      <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0.07)", "rgba(255,255,255,0.025)", "rgba(255,255,255,0)"]}
        locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={s.sheen} />
      <View style={[padded && { padding: 18 }, inner]}>{children}</View>
    </View>
  );
}

/** A darker tile set into a pane, for one number or one chart. */
export function Well({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.well, style]}>{children}</View>;
}

export function Hairline({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: C.hairlineStrong }, style]} />;
}

/** A rule that fades at both ends. */
export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  return <LinearGradient colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.22)", "rgba(255,255,255,0)"]}
    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[{ height: 1 }, style]} />;
}

// ---------------------------------------------------------------- buttons, pills, chips

export function PrimaryButton({ label, onPress, glyph, small, disabled, wide, hint }: {
  label: string; onPress: () => void; glyph?: Glyph; small?: boolean; disabled?: boolean; wide?: boolean; hint?: string;
}) {
  return (
    <Tap onPress={onPress} disabled={disabled} label={label} hint={hint} feel="press" outer={wide ? { alignSelf: "stretch" } : undefined}>
      <LinearGradient colors={EMBER as unknown as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.button, small && s.buttonSmall, s.emberGlow]}>
        {glyph && <Icon g={glyph} size={small ? 14 : 16} color={C.accentInk} />}
        <Text style={[s.buttonText, small && s.buttonTextSmall, { color: C.accentInk, marginLeft: glyph ? 7 : 0 }]}>{label}</Text>
      </LinearGradient>
    </Tap>
  );
}

export function SecondaryButton({ label, onPress, glyph, small, tone = C.ink, disabled, hint }: {
  label: string; onPress: () => void; glyph?: Glyph; small?: boolean; tone?: string; disabled?: boolean; hint?: string;
}) {
  return (
    <Tap onPress={onPress} disabled={disabled} label={label} hint={hint}
      style={[s.button, small && s.buttonSmall, s.secondary, tone !== C.ink && { borderColor: `${tone}66` }]}>
      {glyph && <Icon g={glyph} size={small ? 14 : 16} color={tone} />}
      <Text style={[s.buttonText, small && s.buttonTextSmall, { color: tone, marginLeft: glyph ? 7 : 0 }]}>{label}</Text>
    </Tap>
  );
}

export function Pill({ label, active, onPress, glyph, dot }: { label: string; active?: boolean; onPress: () => void; glyph?: Glyph; dot?: string }) {
  return (
    <Tap onPress={onPress} label={label} selected={active} role="button" style={[s.pill, active ? s.pillOn : s.pillIdle]}>
      {dot && <View style={[s.dot, { backgroundColor: dot }]} />}
      {glyph && <Icon g={glyph} size={13} color={active ? "#141312" : C.inkSoft} />}
      <Text style={[s.pillText, active && { color: "#141312" }]}>{label}</Text>
    </Tap>
  );
}

/** A state, said with an icon and a word: never color alone. */
export function Chip({ glyph, label, color = C.accent }: { glyph: Glyph; label: string; color?: string }) {
  return (
    <View style={[s.chip, { backgroundColor: `${color}1A`, borderColor: `${color}55` }]}>
      <Icon g={glyph} size={11} color={color} />
      <Text style={s.chipText}>{label.toUpperCase()}</Text>
    </View>
  );
}

export function PreviewTag({ label = "Preview · sample data" }: { label?: string }) {
  return <Chip glyph={{ f: "eye" }} label={label} color={C.cool} />;
}

/** A quiet link in ember: for the third thing on a row that already has two buttons. */
export function TextLink({ label, onPress, glyph }: { label: string; onPress: () => void; glyph?: Glyph }) {
  return (
    <Tap onPress={onPress} label={label} style={{ flexDirection: "row", alignItems: "center", gap: 5, minHeight: 36, paddingHorizontal: 4 }}>
      {glyph && <Icon g={glyph} size={13} color={C.accent} />}
      <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.accent }}>{label}</Text>
    </Tap>
  );
}

// ---------------------------------------------------------------- controls

export function Toggle({ value, onChange, label, sub, glyph, disabled, hint, last, lock }: {
  value: boolean; onChange: (v: boolean) => void; label: string; sub?: string; glyph?: Glyph;
  disabled?: boolean; hint?: string; last?: boolean; lock?: string;
}) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: value ? 1 : 0, useNativeDriver: NATIVE, speed: 22, bounciness: 7 }).start();
  }, [value, x]);
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityHint={hint}
      accessibilityState={{ checked: value, disabled: !!disabled }} disabled={disabled}
      onPress={() => { haptic.tap(); onChange(!value); }} style={[s.row, last && { borderBottomWidth: 0 }]}>
      {glyph && <View style={s.rowIcon}><Icon g={glyph} size={16} color={value ? C.accent : C.inkSoft} /></View>}
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={T.label}>{label}</Text>
        {!!sub && <Text style={[T.small, { marginTop: 2 }]}>{sub}</Text>}
        {!!lock && <Text style={[T.mono, { marginTop: 4, color: C.accent }]}>{lock.toUpperCase()}</Text>}
      </View>
      <View style={[s.track, value && { backgroundColor: C.accent, borderColor: C.accent }, disabled && { opacity: 0.45 }]}>
        <Animated.View style={[s.knob, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [3, 21] }) }] }]} />
      </View>
    </Pressable>
  );
}

/** How far along, as a row of ticks: lit up to the value, the number in ink beside it. */
export function Meter({ value, max = 1, label, valueLabel, color = C.accent, height = 12, ticks = 36 }: {
  value: number; max?: number; label?: string; valueLabel?: string; color?: string; height?: number; ticks?: number;
}) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  const on = Math.round(pct * ticks);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100), text: valueLabel }}>
      {(label || valueLabel) && (
        <View style={[s.rowBetween, { marginBottom: 7 }]}>
          {!!label && <Text style={[T.small, { flex: 1, paddingRight: 8 }]}>{label}</Text>}
          {!!valueLabel && <Text style={[T.mono, { color: C.ink }]}>{valueLabel}</Text>}
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 2, height }}>
        {Array.from({ length: ticks }, (_, i) => (
          <View key={i} style={{ flex: 1, borderRadius: 1, backgroundColor: i < on ? color : "rgba(255,255,255,0.1)" }} />
        ))}
      </View>
    </View>
  );
}

/** A gauge of ticks around a dial, the number in its middle. */
export function Ring({ value, size = 96, stroke = 7, color = C.accent, children, label, ticks = 60 }: {
  value: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode; label?: string; ticks?: number;
}) {
  const pct = Math.max(0, Math.min(1, value));
  const on = Math.round(pct * ticks);
  const c = size / 2, outer = size / 2 - 1.5, inner = outer - stroke;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityRole="progressbar"
      accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        {Array.from({ length: ticks }, (_, i) => {
          const a = -Math.PI / 2 + (i / ticks) * Math.PI * 2;
          const long = i % 5 === 0;
          const r0 = long ? inner - 2.5 : inner;
          return (
            <Line key={i} x1={c + Math.cos(a) * r0} y1={c + Math.sin(a) * r0} x2={c + Math.cos(a) * outer} y2={c + Math.sin(a) * outer}
              stroke={i < on ? color : "rgba(255,255,255,0.17)"} strokeWidth={long ? 1.6 : 1.1} strokeLinecap="round" />
          );
        })}
      </Svg>
      {children}
    </View>
  );
}

/** One number, read across the room: its name above, the figure in light weight below. */
export function Stat({ value, label, sub, size = 36, align = "left" }: { value: string; label: string; sub?: string; size?: number; align?: "left" | "center" }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}${sub ? `, ${sub}` : ""}`} style={align === "center" && { alignItems: "center" }}>
      <Text style={[T.mono, { fontSize: 9.5, textAlign: align }]} numberOfLines={2}>{label.toUpperCase()}</Text>
      <Text style={[T.numeral, { fontSize: size, lineHeight: size * 1.12, marginTop: 4, textAlign: align,
        fontFamily: size < 26 ? F.light : F.thin }]}>{value}</Text>
      {!!sub && <Text style={[T.small, { marginTop: 2, textAlign: align }]}>{sub}</Text>}
    </View>
  );
}

export function Row({ glyph, title, sub, right, onPress, last, tint = C.inkSoft }: {
  glyph?: Glyph; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; last?: boolean; tint?: string;
}) {
  const body = (
    <>
      {glyph && <View style={s.rowIcon}><Icon g={glyph} size={16} color={tint} /></View>}
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={T.label}>{title}</Text>
        {!!sub && <Text style={[T.small, { marginTop: 2 }]}>{sub}</Text>}
      </View>
      {right ?? (onPress ? <Icon g={{ f: "chevron-right" }} size={17} color={C.faint} /> : null)}
    </>
  );
  return onPress
    ? <Tap onPress={onPress} label={title} hint={sub} style={[s.row, last && { borderBottomWidth: 0 }]}>{body}</Tap>
    : <View style={[s.row, last && { borderBottomWidth: 0 }]} accessible accessibilityLabel={`${title}${sub ? `, ${sub}` : ""}`}>{body}</View>;
}

/** A dot that breathes: the live light on a status line. Still when the phone asks for less motion. */
export function Pulse({ color, size = 7 }: { color: string; size?: number }) {
  const still = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }));
    loop.start();
    return () => loop.stop();
  }, [t, still]);
  return (
    <View style={{ width: size * 2.4, height: size * 2.4, alignItems: "center", justifyContent: "center" }}>
      {!still && <Animated.View style={{ position: "absolute", width: size, height: size, borderRadius: size, backgroundColor: color,
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }] }} />}
      <View style={{ width: size, height: size, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

/** Her status, one line, the way a control room shows it: the live state first, then the rest. */
export function StatusStrip({ items, color = C.good }: { items: string[]; color?: string }) {
  return (
    <View style={s.strip} accessible accessibilityLabel={items.join(". ")}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: "center", paddingHorizontal: 10 }}>
        {items.map((it, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center" }}>
            {i === 0 ? <Pulse color={color} /> : <View style={s.stripRule} />}
            <Text style={[s.stripText, i === 0 && { color: C.ink }]} numberOfLines={1}>{it.toUpperCase()}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: Array<{ id: T; label: string }>; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
      {options.map(o => <Pill key={o.id} label={o.label} active={o.id === value} onPress={() => onChange(o.id)} />)}
    </ScrollView>
  );
}

// ---------------------------------------------------------------- charts

/** A chart of dots: one column per step, lit from the floor up. Tap a column to read it. */
export function DotMatrix({ values, rows = 8, labels, color = C.ink, label, read, picked, onPick }: {
  values: number[]; rows?: number; labels?: string[]; color?: string; label: string;
  read: (i: number) => string; picked?: number | null; onPick?: (i: number | null) => void;
}) {
  const peak = Math.max(...values, 1e-9);
  return (
    <View accessibilityLabel={label}>
      <View style={{ flexDirection: "row", height: rows * 9 + 2 }}>
        {values.map((v, i) => {
          const lit = Math.max(v > 0 ? 1 : 0, Math.round((v / peak) * rows));
          const on = picked === i;
          return (
            <Pressable key={i} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end" }}
              accessibilityRole="button" accessibilityLabel={read(i)} accessibilityState={{ selected: on }}
              onPress={() => { haptic.tap(); onPick?.(on ? null : i); }}>
              {Array.from({ length: rows }, (_, r) => {
                const k = rows - 1 - r;
                const isLit = k < lit;
                return (
                  <View key={r} style={{ width: 5, height: 5, borderRadius: 3, marginTop: 4,
                    backgroundColor: isLit ? (on ? C.accent : color) : "rgba(255,255,255,0.1)",
                    opacity: isLit && !on ? 0.5 + 0.5 * ((k + 1) / Math.max(lit, 1)) : 1 }} />
                );
              })}
            </Pressable>
          );
        })}
      </View>
      {!!labels && (labels.length === values.length ? (
        <View style={{ flexDirection: "row", marginTop: 8 }}>
          {labels.map((l, i) => <Text key={i} style={[T.mono, { fontSize: 9, flex: 1, textAlign: "center" }, picked === i && { color: C.accent }]}>{l}</Text>)}
        </View>
      ) : (
        <View style={[s.rowBetween, { marginTop: 8 }]}>
          {labels.map(l => <Text key={l} style={[T.mono, { fontSize: 9 }]}>{l}</Text>)}
        </View>
      ))}
    </View>
  );
}

const pad2 = (n: number) => String(n).padStart(2, "0");
export const clock = (h: number) => `${pad2(Math.floor(((h % 24) + 24) % 24))}:${pad2(Math.round((h % 1) * 60) % 60)}`;

/** The day as a ruler of ticks: her hours lit, now marked, a finger scrubs to any hour. */
export function DayScrubber({ spans, now, value, onChange }: {
  spans: Array<{ from: number; to: number; color: string }>; now: number; value: number; onChange: (h: number) => void;
}) {
  const [w, setW] = useState(0);
  const wRef = useRef(0);
  const cb = useRef(onChange);
  cb.current = onChange;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: e => cb.current(snap(e.nativeEvent.locationX)),
    onPanResponderMove: e => cb.current(snap(e.nativeEvent.locationX)),
  })).current;
  function snap(x: number) {
    const width = wRef.current || 1;
    return Math.max(0, Math.min(24, Math.round((x / width) * 96) / 4));
  }
  const inSpan = (h: number) => spans.find(sp => (sp.to > 24 ? h >= sp.from || h < sp.to - 24 : h >= sp.from && h < sp.to));
  const ticks = 97;
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel={`The day. Showing ${clock(value)}`}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={e => onChange(Math.max(0, Math.min(24, value + (e.nativeEvent.actionName === "increment" ? 1 : -1))))}>
      <View style={{ height: 22 }}>
        {w > 0 && (
          <View style={[s.scrubChip, { left: Math.max(0, Math.min(w - 52, (value / 24) * w - 26)) }]}>
            <Text style={s.scrubChipText}>{clock(value)}</Text>
          </View>
        )}
      </View>
      <View {...pan.panHandlers} onLayout={e => { wRef.current = e.nativeEvent.layout.width; setW(e.nativeEvent.layout.width); }}
        style={{ height: 34, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
        {Array.from({ length: ticks }, (_, i) => {
          const h = i / 4;
          const sp = inSpan(h);
          const major = i % 24 === 0, hour = i % 4 === 0;
          return (
            <View key={i} pointerEvents="none" style={{ width: 1, height: major ? 24 : hour ? 16 : 10, borderRadius: 1,
              backgroundColor: sp ? sp.color : h <= now ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.16)" }} />
          );
        })}
        {w > 0 && <View pointerEvents="none" style={[s.scrubLine, { left: (value / 24) * w - 0.75 }]} />}
        {w > 0 && <View pointerEvents="none" style={[s.nowDot, { left: (now / 24) * w - 3 }]} />}
      </View>
      <View style={[s.rowBetween, { marginTop: 8 }]}>
        {["00:00", "06:00", "12:00", "18:00", "24:00"].map(l => <Text key={l} style={[T.mono, { fontSize: 9 }]}>{l}</Text>)}
      </View>
    </View>
  );
}

export type Step = { label: string; at?: string; state: "done" | "now" | "next" };

/** What happened, in order, the way an incident is logged: done, happening, still to come. Side by side when every
 *  step has room for its longest word; one under another, like a log, when the space is narrow. */
export function Steps({ steps, color = C.accent }: { steps: Step[]; color?: string }) {
  const [width, setWidth] = useState(0);
  const longest = Math.max(...steps.flatMap(st => st.label.split(/\s+/).map(w => w.length)));
  const across = width === 0 || width / steps.length >= longest * 6 + 2;
  const rail = (st: Step) => (st.state === "next" ? "rgba(255,255,255,0.14)" : color);
  const mark = (st: Step) => (st.state === "now" ? <Pulse color={color} size={8} />
    : <View style={[s.stepDot, st.state === "done" ? { backgroundColor: color, borderColor: color } : { backgroundColor: "#1A1918" }]} />);
  const at = (st: Step) => (st.state === "now" ? color : C.faint);
  const last = steps.length - 1;
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} accessible
      accessibilityLabel={steps.map(st => `${st.label}${st.at ? ` at ${st.at}` : ""}: ${st.state === "done" ? "done" : st.state === "now" ? "now" : "to come"}`).join(". ")}>
      {across ? (
        <View style={{ flexDirection: "row" }}>
          {steps.map((st, i) => (
            <View key={st.label} style={{ flex: 1, alignItems: "center" }}>
              <View style={{ height: 18, alignSelf: "stretch", justifyContent: "center" }}>
                <View style={[s.stepLine, i === 0 && { left: "50%" }, i === last && { right: "50%" }, { backgroundColor: rail(st) }]} />
                <View style={{ alignSelf: "center" }}>{mark(st)}</View>
              </View>
              <Text style={[s.stepLabel, st.state === "next" && { color: C.muted }]} numberOfLines={2}>{st.label}</Text>
              {!!st.at && <Text style={[T.mono, { fontSize: 8.5, marginTop: 2, color: at(st) }]}>{st.at}</Text>}
            </View>
          ))}
        </View>
      ) : (
        steps.map((st, i) => (
          <View key={st.label} style={{ flexDirection: "row" }}>
            <View style={{ width: 12, alignItems: "center" }}>
              {/* the rail into each step takes that step's colour */}
              {i > 0 && <View style={[s.stepRail, { top: 0, height: 9, backgroundColor: rail(st) }]} />}
              {i < last && <View style={[s.stepRail, { top: 9, bottom: 0, backgroundColor: rail(steps[i + 1]) }]} />}
              <View style={{ height: 18, justifyContent: "center" }}>{mark(st)}</View>
            </View>
            <View style={[s.stepRow, i < last && { paddingBottom: 8 }]}>
              <Text style={[s.stepLabel, s.stepLabelLog, st.state === "next" && { color: C.muted }]}>{st.label}</Text>
              {!!st.at && <Text style={[T.mono, { fontSize: 9, color: at(st) }]}>{st.at}</Text>}
            </View>
          </View>
        ))
      )}
    </View>
  );
}

// ---------------------------------------------------------------- sheets and the hold

export function Sheet({ visible, onClose, eyebrow, title, children }: {
  visible: boolean; onClose: () => void; eyebrow?: string; title: string; children: React.ReactNode;
}) {
  const y = useRef(new Animated.Value(400)).current;
  useEffect(() => {
    if (visible) Animated.spring(y, { toValue: 0, useNativeDriver: NATIVE, speed: 16, bounciness: 4 }).start();
    else y.setValue(400);
  }, [visible, y]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.5)" }]} />
      <Animated.View style={[s.sheetWrap, { transform: [{ translateY: y }] }]}>
        <Glass deep padded={false} inner={{ padding: 20, paddingBottom: 30 }}>
          <View style={s.handle} />
          <View style={[s.rowBetween, { marginBottom: 14 }]}>
            <View style={{ flex: 1 }}>
              {!!eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
              <Text accessibilityRole="header" style={[T.display, { fontSize: 22, marginTop: 5 }]}>{title}</Text>
            </View>
            <Tap onPress={onClose} label="Close" style={s.closeBtn}><Icon g={{ f: "x" }} size={17} color={C.inkSoft} /></Tap>
          </View>
          <ScrollView style={{ maxHeight: 560 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </Glass>
      </Animated.View>
    </Modal>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** STOP: press and hold, the ring filling under your thumb. With a screen reader, it asks once instead. */
export function HoldButton({ onComplete, onAccessibleStop, size = 44, label = "STOP", duration = 1100 }: {
  onComplete: () => void; onAccessibleStop: () => void; size?: number; label?: string; duration?: number;
}) {
  const p = useRef(new Animated.Value(0)).current;
  const fired = useRef(false);
  const r = size / 2 - 2.5, len = 2 * Math.PI * r;
  const start = () => {
    fired.current = false;
    haptic.press();
    Animated.timing(p, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: false }).start(({ finished }) => {
      if (finished && !fired.current) { fired.current = true; haptic.warn(); onComplete(); p.setValue(0); }
    });
  };
  const cancel = () => { if (!fired.current) Animated.timing(p, { toValue: 0, duration: 220, useNativeDriver: false }).start(); };
  return (
    <Pressable onPressIn={start} onPressOut={cancel} accessibilityRole="button" accessibilityLabel="STOP"
      accessibilityHint="Press and hold to stop everything Lucy is doing. Her network is cut first."
      accessibilityActions={[{ name: "activate", label: "STOP" }]} onAccessibilityAction={onAccessibleStop}
      hitSlop={8} style={{ width: size, height: size }}>
      <LinearGradient colors={CRITICAL as unknown as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.stop, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={[s.stopText, { fontSize: Math.max(9, size * 0.2) }]}>{label}</Text>
      </LinearGradient>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }} pointerEvents="none">
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke="#FFFFFF" strokeWidth={2.4} fill="none" strokeLinecap="round"
          strokeDasharray={`${len} ${len}`} strokeDashoffset={p.interpolate({ inputRange: [0, 1], outputRange: [len, 0] })} />
      </Svg>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tick: { width: 2, height: 10, borderRadius: 1, backgroundColor: C.inkSoft, opacity: 0.55, marginRight: 7 },
  glass: { borderRadius: R.lg, borderWidth: 1, overflow: "hidden" },
  sheen: { position: "absolute", left: 0, right: 0, top: 0, height: 140 },
  well: { backgroundColor: C.well, borderRadius: R.md, borderWidth: 1, borderColor: C.hairline, padding: 14 },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", borderRadius: R.pill,
            paddingVertical: 12, paddingHorizontal: 20, minHeight: 44 },
  buttonSmall: { paddingVertical: 8, paddingHorizontal: 15, minHeight: 36 },
  buttonText: { fontFamily: F.semibold, fontSize: 14, letterSpacing: -0.1 },
  buttonTextSmall: { fontSize: 13 },
  secondary: { borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", backgroundColor: "rgba(255,255,255,0.06)" },
  emberGlow: { shadowColor: "#FF8A3D", shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: R.pill, paddingVertical: 8, paddingHorizontal: 14, minHeight: 36 },
  pillOn: { backgroundColor: C.ink },
  pillIdle: { borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.04)" },
  pillText: { fontFamily: F.medium, fontSize: 13, color: C.inkSoft },
  dot: { width: 7, height: 7, borderRadius: 4 },
  chip: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 5, borderRadius: 6, borderWidth: 1,
          paddingVertical: 4, paddingHorizontal: 8 },
  chipText: { fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.8, color: C.ink },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth,
         borderBottomColor: C.hairlineStrong, minHeight: 52 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 12,
             backgroundColor: C.well, borderWidth: 1, borderColor: C.hairline },
  track: { width: 46, height: 28, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1,
           borderColor: C.hairlineStrong, justifyContent: "center" },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOpacity: 0.35,
          shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  strip: { borderRadius: R.pill, borderWidth: 1, borderColor: C.hairline, backgroundColor: "rgba(0,0,0,0.28)", height: 36, justifyContent: "center" },
  stripRule: { width: 1, height: 12, backgroundColor: C.hairlineStrong, marginHorizontal: 12 },
  stripText: { fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.9, color: C.muted },
  scrubChip: { position: "absolute", width: 52, height: 20, borderRadius: 5, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  scrubChipText: { fontFamily: F.mono, fontSize: 10, color: "#141312" },
  scrubLine: { position: "absolute", bottom: 0, width: 1.5, height: 34, backgroundColor: C.ink },
  nowDot: { position: "absolute", bottom: -9, width: 6, height: 6, borderRadius: 3, backgroundColor: C.accent },
  stepLine: { position: "absolute", left: 0, right: 0, height: 1.5, top: 8.25 },
  stepDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.3)" },
  stepLabel: { fontFamily: F.medium, fontSize: 10, lineHeight: 13, color: C.ink, textAlign: "center", marginTop: 6, paddingHorizontal: 1 },
  stepRail: { position: "absolute", width: 1.5 },
  stepRow: { flex: 1, minHeight: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingLeft: 10 },
  stepLabelLog: { fontSize: 12, lineHeight: 16, textAlign: "left", marginTop: 0, paddingHorizontal: 0, flexShrink: 1 },
  sheetWrap: { position: "absolute", left: 10, right: 10, bottom: 10 },
  handle: { alignSelf: "center", width: 38, height: 4, borderRadius: 2, backgroundColor: C.hairlineStrong, marginBottom: 14 },
  closeBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
              backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.hairline },
  stop: { alignItems: "center", justifyContent: "center", shadowColor: "#FF4D4D", shadowOpacity: 0.55, shadowRadius: 12 },
  stopText: { fontFamily: F.bold, letterSpacing: 1, color: "#FFFFFF" },
});

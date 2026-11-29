import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { flat, glass, radius as radiusScale } from "../theme";

/**
 * SURFACES AFTER THE 2026 PASS (v29) — glass only where her hand
 * lands. The house now keeps two kinds of surface, and the line
 * between them is touch:
 *
 * - INTERACTIVE surfaces (GlassPanel / GlassFill below) keep true
 *   glassmorphism: a real backdrop blur (expo-blur's BlurView; on
 *   web the platform's backdrop-filter) under a translucent smoked
 *   tint, hairline light edges, a soft shadow. These are reserved
 *   for what her hand actually lands on: the dock, the Chat
 *   composer, the Chat rail, the history drawer, the Controls
 *   switch bar, buttons and chips.
 * - CONTENT surfaces (FlatPanel / FlatFill below) are FLAT: a
 *   solid matte near-black fill, one hairline border, one soft
 *   ambient shadow — no blur, no specular rim, no pooled light.
 *   Cards, panels, room cards, detail panels, search and toolbar
 *   containers, message bubbles. If a surface looks empty once
 *   its effects leave, that emptiness is the design.
 *
 * The palette stays hers: smoked glass and matte black over the
 * black field. Violet never tints a surface; it lives at strength
 * only inside the fractal brain.
 */
export function GlassPanel({ children, radius = radiusScale.md, intensity = 46, tint = glass.tint, style, contentStyle }: {
  children: ReactNode;
  radius?: number;
  /** Backdrop blur strength, 0–100. */
  intensity?: number;
  tint?: string;
  /** Shell style: margins, positioning, flex — the pane's placement. */
  style?: StyleProp<ViewStyle>;
  /** Content style: padding and inner layout. */
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.shell, { borderRadius: radius }, style]}>
      <View pointerEvents="none" style={[styles.clip, { borderRadius: radius }]}>
        <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
        <View style={styles.topLight} />
        <View style={styles.leftLight} />
        <View style={styles.bottomShade} />
      </View>
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

/**
 * The frosted layers alone, for surfaces that carry their own press
 * handling (buttons, the composer, the rail): an absolutely filled
 * blur + tint + light edges, clipped by the parent's radius.
 */
export function GlassFill({ intensity = 40, tint = glass.tint, radius = 9999 }: {
  intensity?: number;
  tint?: string;
  radius?: number;
}) {
  return (
    <View pointerEvents="none" style={[styles.fillClip, { borderRadius: radius }]}>
      <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
      <View style={styles.topLight} />
      <View style={styles.leftLight} />
    </View>
  );
}

/**
 * A flat content panel: solid matte near-black, one hairline
 * border, one soft ambient shadow. No blur, no light edges.
 */
export function FlatPanel({ children, radius = radiusScale.md, style, contentStyle }: {
  children: ReactNode;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.flatShell, { borderRadius: radius }, style]}>
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

/**
 * The flat fill alone, for content surfaces that carry their own
 * layout (message bubbles): an absolutely filled matte layer,
 * clipped by the parent's radius.
 */
export function FlatFill({ radius = radiusScale.md }: { radius?: number }) {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: flat.fill }]}
    />
  );
}

const styles = StyleSheet.create({
  flatShell: {
    borderWidth: 1,
    borderColor: flat.edge,
    backgroundColor: flat.fill,
    boxShadow: flat.shadow,
  },
  shell: {
    borderWidth: 1,
    borderColor: glass.edge,
    boxShadow: glass.shadow,
    backgroundColor: "transparent",
  },
  clip: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  fillClip: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  // Light catching the pane: a bright hairline along the top rim,
  // a softer one down the left, and a breath of shade at the foot —
  // the three together are what read as glass rather than plastic.
  topLight: {
    position: "absolute", top: 0, left: "6%", right: "6%", height: 1,
    backgroundColor: "rgba(255,255,255,0.34)",
  },
  leftLight: {
    position: "absolute", left: 0, top: "10%", bottom: "22%", width: 1,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  bottomShade: {
    position: "absolute", left: 0, right: 0, bottom: 0, height: 14,
    backgroundColor: "rgba(0,0,0,0.14)",
  },
});

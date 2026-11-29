import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { glass, radius as radiusScale } from "../theme";

/**
 * TRUE GLASSMORPHISM — the style she named. A panel in this house is
 * not a tint pretending to be glass. It is a frosted pane:
 *
 * - a real backdrop blur (expo-blur's BlurView; on web it is the
 *   platform's backdrop-filter), so the mirror's life behind the
 *   panel — the specular sweep, the chrome lines, the atlas, her
 *   bubble's glow — shows THROUGH it, softened;
 * - a translucent smoked tint over the blur, never opaque;
 * - bright hairline light edges catching on the top and the left,
 *   the way light catches a real pane's rim;
 * - a soft, deep shadow under the pane, so it floats.
 *
 * Where a platform cannot blur, the translucent tint alone carries
 * the panel — the fallback is honest glass-tint, never a solid fill.
 * The palette stays hers: smoked glass over the black mirror.
 * Violet never tints the glass; it lives at strength only inside
 * the fractal brain.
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

const styles = StyleSheet.create({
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

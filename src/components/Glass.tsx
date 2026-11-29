import { useId, useState, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { glassScale, radius as radiusScale, type GlassTier } from "../theme";

/**
 * LIQUID GLASS (v26) — the style she named, in the optical terms
 * she handed over. A panel in this house is a thin pane of glass
 * floating over the mirror, and it is built from four named
 * materials, all of them valued in the theme's glassScale and
 * nowhere else:
 *
 * - BACKDROP BLUR. A real blur (expo-blur's BlurView; the
 *   platform's backdrop-filter on web) so the backdrop behind the
 *   pane — her skies under their opaque shiny filters, the
 *   mirror's moving light — shows through it, softened. The glass
 *   has something to bend, on every screen.
 * - THIN, LOW TINT. The fill is a whisper of tint over the blur
 *   (glassScale fills run 0.12–0.24 opacity by class). Nothing
 *   milky, nothing plastic, no thick bevels.
 * - SPECULAR RIM. One thin highlight rides the light-facing edge
 *   — the top edge, where the mirror's light travels — at full
 *   strength at its heart and falling away toward the corners,
 *   with a fainter line continuing around the pane so the whole
 *   edge reads as cut glass.
 * - CHROMATIC DISPERSION, OUTER EDGE ONLY. In the rim's
 *   outermost line, a faint color split — magenta a breath one
 *   way, cyan the other — at glassScale.dispersion strength.
 *   It lives on that outer line and nowhere else in the app.
 *
 * Shadows are soft and shallow (glassScale.shadow). Where a
 * platform cannot blur, the thin tint alone carries the pane —
 * the fallback is honest glass-tint, never a solid fill.
 * Violet never tints the glass; it lives at strength only
 * inside the fractal brain.
 */

/** The rim drawn as one measured SVG: dispersion fringe on the
 *  outermost line, the edge line itself, and the specular core
 *  along the light-facing top edge, feathered at its ends. */
export function SpecularRim({ radius }: { radius: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== box.w || height !== box.h) setBox({ w: width, h: height });
  };
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const edge = `${id}-edge`;
  const spec = `${id}-spec`;
  const glow = `${id}-glow`;
  const { w, h } = box;
  const rx = Math.max(0, radius - 1);
  return (
    <View pointerEvents="none" onLayout={onLayout} style={StyleSheet.absoluteFill}>
      {w > 0 && (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={edge} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.34} />
              <Stop offset="0.25" stopColor="#FFFFFF" stopOpacity={0.13} />
              <Stop offset="0.75" stopColor="#FFFFFF" stopOpacity={0.07} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.16} />
            </LinearGradient>
            <LinearGradient id={spec} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="0.22" stopColor="#FFFFFF" stopOpacity={glassScale.specular * 0.55} />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={glassScale.specular} />
              <Stop offset="0.78" stopColor="#FFFFFF" stopOpacity={glassScale.specular * 0.55} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id={glow} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.075} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {/* A breath of light pooled just under the top edge. */}
          <Rect x={1} y={1} width={w - 2} height={Math.min(16, h * 0.3)} fill={`url(#${glow})`} />
          {/* Chromatic dispersion: the outermost line, split a
              breath to either side — magenta left, cyan right —
              visible only where the copies escape the rim. */}
          <Rect x={0.6} y={1} width={w - 2} height={h - 2} rx={rx} fill="none"
            stroke="#FF3CA8" strokeOpacity={glassScale.dispersion} strokeWidth={1} transform="translate(-0.75 0)" />
          <Rect x={0.6} y={1} width={w - 2} height={h - 2} rx={rx} fill="none"
            stroke="#37C8FF" strokeOpacity={glassScale.dispersion} strokeWidth={1} transform="translate(0.75 0)" />
          {/* The edge line itself. */}
          <Rect x={1} y={1} width={w - 2} height={h - 2} rx={rx} fill="none"
            stroke={`url(#${edge})`} strokeWidth={1} />
          {/* The specular core: the light-facing edge, lit. */}
          <Rect x={1} y={0.6} width={w - 2} height={2} rx={1} fill="none"
            stroke={`url(#${spec})`} strokeWidth={1.3} />
        </Svg>
      )}
    </View>
  );
}

export function GlassPanel({ children, radius = radiusScale.md, tier = "panel", style, contentStyle }: {
  children: ReactNode;
  radius?: number;
  /** Surface class from the theme's glassScale — the only source of glass numbers. */
  tier?: GlassTier;
  /** Shell style: margins, positioning, flex — the pane's placement. */
  style?: StyleProp<ViewStyle>;
  /** Content style: padding and inner layout. */
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const spec = glassScale[tier];
  return (
    <View style={[styles.shell, { borderRadius: radius, borderColor: spec.edge }, style]}>
      <View pointerEvents="none" style={[styles.clip, { borderRadius: radius }]}>
        <BlurView intensity={spec.blur} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: spec.fill }]} />
        <View style={styles.bottomShade} />
      </View>
      <SpecularRim radius={radius} />
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

/**
 * The liquid-glass layers alone, for surfaces that carry their
 * own press handling (buttons, the composer, the rail): an
 * absolutely filled blur + thin tint + specular rim, clipped by
 * the parent's radius.
 */
export function GlassFill({ tier = "button", radius = 9999 }: {
  tier?: GlassTier;
  radius?: number;
}) {
  const spec = glassScale[tier];
  return (
    <View pointerEvents="none" style={[styles.fillClip, { borderRadius: radius }]}>
      <BlurView intensity={spec.blur} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: spec.fill }]} />
      <SpecularRim radius={radius} />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderWidth: 1,
    boxShadow: glassScale.shadow,
    backgroundColor: "transparent",
  },
  clip: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  fillClip: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  bottomShade: {
    position: "absolute", left: 0, right: 0, bottom: 0, height: 12,
    backgroundColor: "rgba(0,0,0,0.10)",
  },
});

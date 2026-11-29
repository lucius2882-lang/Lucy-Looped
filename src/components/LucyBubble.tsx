import { useId, useState } from "react";
import { Animated, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import LucyScene from "./LucyScene";
import type { LucyMood } from "../types";

/**
 * Lucy's bubble auto-sizes to the space it is given — there is no
 * fixed point size for her anywhere in the house. The bubble measures
 * its container (onLayout) and takes the smaller of the container's
 * width and height as the disc's diameter, so she is large where a
 * page is open and fitted where it is tight: the same glass, the
 * same fill at every size, on every screen. The disc is a true
 * circle BY CONSTRUCTION — an explicitly sized square, disc × disc,
 * radius disc / 2, centered in the container (the fit law of v25).
 *
 * THE BOWL IS REAL GLASS (v26, her word: "Make the bowl Lucy is
 * in look real — that means no black background, just
 * transparently"). The black gradient halo that once ringed her
 * is GONE. Her artwork now carries its own alpha — the figures
 * keyed out of their dark water, fitted inside the frame with
 * headroom on every side — so the page's own backdrop, sky and
 * mirror light, shows THROUGH the bowl around her, the way a
 * real glass bowl lets the room show through. What makes it read
 * as a bowl is a coded glass treatment laid over the transparent
 * artwork:
 * - a whisper of cool tint across the whole pane;
 * - a lit rim, brightest where the light strikes the top and
 *   falling away around the sides, gathering a little again at
 *   the foot where glass thickens;
 * - a specular crescent along the top inner edge — the bowl's
 *   highlight — with a softer bloom beneath it;
 * - a faint answering crescent low inside, where the glass
 *   bends the light back;
 * - and at the lower rim, two breaths of violet and teal at
 *   whisper strength: her oil-slick sheen, surviving honestly
 *   as a tint in the glass and nowhere else.
 * Nothing black backs her, nothing tints a disc behind her, and
 * no gray impostor returns: the bowl is light on a rim, and she
 * floats in it with room to spare.
 */
export function LucyBubble({ pulse, speaking, boundary, reducedMotion }: LucyMood & {
  pulse: Animated.Value;
}) {
  const [disc, setDisc] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const next = Math.floor(Math.min(width, height));
    if (next > 0 && next !== disc) setDisc(next);
  };
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const rim = `${id}-rim`;
  // The breathing pulse is accepted for the shell's shared rhythm; the
  // scene itself carries the visible motion (the living loop, the
  // speaking lean), so the bubble shell stays still and lets her move.
  void pulse;
  const c = 50;
  const arc = (r: number, fromDeg: number, toDeg: number) => {
    const a = (fromDeg * Math.PI) / 180;
    const b = (toDeg * Math.PI) / 180;
    const x1 = c + r * Math.cos(a);
    const y1 = c + r * Math.sin(a);
    const x2 = c + r * Math.cos(b);
    const y2 = c + r * Math.sin(b);
    const large = toDeg - fromDeg > 180 ? 1 : 0;
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  return (
    <View pointerEvents="none" onLayout={onLayout} style={styles.auto}>
      {disc > 0 && (
        <View style={{ width: disc, height: disc, position: "relative" }}>
          <View style={[styles.glass, { width: disc, height: disc, borderRadius: disc / 2 }]}>
            <LucyScene speaking={speaking} boundary={boundary} reducedMotion={reducedMotion} />
          </View>
          <Svg width={disc} height={disc} viewBox="0 0 100 100"
            style={{ position: "absolute", left: 0, top: 0 }}>
            <Defs>
              <LinearGradient id={rim} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
                <Stop offset="0.3" stopColor="#FFFFFF" stopOpacity={0.30} />
                <Stop offset="0.62" stopColor="#FFFFFF" stopOpacity={0.16} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.42} />
              </LinearGradient>
            </Defs>
            {/* The pane's whisper of tint — glass, not backing. */}
            <Circle cx={c} cy={c} r={49.2} fill="#B9CFEA" opacity={0.05} />
            {/* The oil-slick sheen, as tint in the glass only:
                a breath of violet low-left, a breath of teal
                low-right, at the rim where the light pools. */}
            <Path d={arc(48.6, 118, 168)} stroke="#8B5CF6" strokeWidth={2.6} strokeOpacity={0.10} fill="none" strokeLinecap="round" />
            <Path d={arc(48.6, 14, 62)} stroke="#2DD4BF" strokeWidth={2.6} strokeOpacity={0.08} fill="none" strokeLinecap="round" />
            {/* The refraction answer: a faint crescent low inside
                the bowl, where the glass bends light back. */}
            <Path d={arc(44.5, 38, 142)} stroke="#FFFFFF" strokeWidth={3.2} strokeOpacity={0.10} fill="none" strokeLinecap="round" />
            {/* The specular crescent: the bowl's highlight, wide
                and soft beneath, thin and bright at its heart. */}
            <Path d={arc(47.6, 198, 342)} stroke="#FFFFFF" strokeWidth={4.6} strokeOpacity={0.16} fill="none" strokeLinecap="round" />
            <Path d={arc(47.6, 208, 332)} stroke="#FFFFFF" strokeWidth={1.7} strokeOpacity={0.85} fill="none" strokeLinecap="round" />
            {/* The lit rim itself. */}
            <Circle cx={c} cy={c} r={49.2} fill="none" stroke={`url(#${rim})`} strokeWidth={1.15} />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  auto: { flex: 1, width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  glass: {
    alignItems: "center", justifyContent: "center", overflow: "hidden",
    boxShadow: "0 6px 18px rgba(0,0,0,0.38)",
  },
});

import { useEffect, useRef, useState } from "react";
import { Animated, AppState, Image, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { MirrorSurface } from "./MirrorSurface";

/**
 * The living sky — the world's backdrop, and the ground the
 * glassmorphism lays over. Three skies, hers, chosen by the
 * device's local time:
 *
 * - MORNING, 05:00–12:00 — the blue sky, sun rays through cloud.
 * - AFTERNOON, 12:00–19:00 — the orange sky, golden light low.
 * - NIGHT, 19:00–05:00 — the black storm sky, one bright break.
 *
 * The bands are simple and deterministic: the hour alone decides.
 * When the hour crosses a band, the new sky crossfades over the old
 * across a slow breath rather than swapping hard; under reduced
 * motion the swap is instant. The choice is re-checked on a slow
 * timer and whenever the app returns to the foreground.
 *
 * THE OPAQUE SHINY FILTER (v25, her word: "Obscure the background
 * more. I don't want it to be crystal clear — it needs an overlay.
 * Opaque shiny filter."). The dimming veil this file once carried
 * (0.48–0.58) left her storm clouds readable enough to compete with
 * everything on the page. Now each sky lies under a near-opaque
 * dark filter with a glossy sheen finish: the photograph survives
 * only as faint atmosphere and texture moving behind the glass —
 * never a readable picture. Each filter color carries a whisper of
 * its sky's character (morning cool blue-black, afternoon warm
 * brown-black, night neutral black) at strengths tuned per sky:
 * morning 0.90 (the brightest photograph needs the deepest filter),
 * afternoon 0.88, night 0.85. The sheen is a fixed diagonal gloss
 * laid over the filter — light resting on a dark polished surface —
 * and the mirror's own light (chrome lines, the slow sweep, the
 * vignette) rides above it. The UI owns the frame; the sky is
 * weather behind glass.
 */

export type SkyName = "morning" | "afternoon" | "night";

const SKIES: Record<SkyName, { source: number; filter: string; filterOpacity: number }> = {
  morning: { source: require("../../assets/sky-morning.jpg"), filter: "#04060B", filterOpacity: 0.90 },
  afternoon: { source: require("../../assets/sky-afternoon.jpg"), filter: "#0A0503", filterOpacity: 0.88 },
  night: { source: require("../../assets/sky-night.jpg"), filter: "#020203", filterOpacity: 0.85 },
};

/** The bands, by local hour: blue morning, orange afternoon, black night. */
export function skyForHour(hour: number): SkyName {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 19) return "afternoon";
  return "night";
}

/**
 * A dormant render-harness hook: a specific sky can be forced with
 * `?sky=morning|afternoon|night` in the web URL, or a `__LUCY_SKY__`
 * global, so every hour of her world can be verified on demand. It
 * changes nothing in ordinary use.
 */
function forcedSky(): SkyName | null {
  const g = globalThis as { __LUCY_SKY__?: string };
  if (g.__LUCY_SKY__ === "morning" || g.__LUCY_SKY__ === "afternoon" || g.__LUCY_SKY__ === "night") return g.__LUCY_SKY__;
  if (typeof window !== "undefined" && window.location?.search) {
    const value = new URLSearchParams(window.location.search).get("sky");
    if (value === "morning" || value === "afternoon" || value === "night") return value;
  }
  return null;
}

function SkyLayer({ sky, opacity }: { sky: SkyName; opacity: Animated.Value | number }) {
  const { source, filter, filterOpacity } = SKIES[sky];
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      {/* Her word: the portrait-rotated sky stretches to fit the
          frame exactly — the whole photograph always visible,
          never cropped, never letterboxed. */}
      <Image source={source} style={StyleSheet.absoluteFill} resizeMode="stretch" accessible={false} />
      {/* The opaque filter: near-solid dark, faintly tinted with
          its sky's character, so the photograph reads as texture
          and atmosphere only. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: filter, opacity: filterOpacity }]} />
      {/* The shiny finish: a diagonal gloss resting on the filter,
          brightest toward the top-left, so the dark reads as a
          polished surface and not a flat matte. */}
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`sky-gloss-${sky}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.055} />
            <Stop offset="0.38" stopColor="#FFFFFF" stopOpacity={0.018} />
            <Stop offset="0.62" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.026} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#sky-gloss-${sky})`} />
      </Svg>
    </Animated.View>
  );
}

export function SkyBackdrop({ reducedMotion }: { reducedMotion: boolean }) {
  const forced = useRef(forcedSky()).current;
  const [active, setActive] = useState<SkyName>(() => forced ?? skyForHour(new Date().getHours()));
  const [incoming, setIncoming] = useState<SkyName | null>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    if (forced) return;
    const check = () => {
      const next = skyForHour(new Date().getHours());
      if (next === activeRef.current) return;
      if (reducedMotion) {
        setActive(next);
        setIncoming(null);
        return;
      }
      setIncoming(next);
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 1600, useNativeDriver: true }).start(({ finished }) => {
        if (finished) {
          setActive(next);
          setIncoming(null);
        }
      });
    };
    const timer = setInterval(check, 30000);
    const subscription = AppState.addEventListener("change", state => { if (state === "active") check(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [forced, reducedMotion, fade]);

  return (
    <View pointerEvents="none" style={styles.root} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SkyLayer sky={active} opacity={1} />
      {incoming && <SkyLayer sky={incoming} opacity={fade} />}
      <MirrorSurface reducedMotion={reducedMotion} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: "#040405" },
});

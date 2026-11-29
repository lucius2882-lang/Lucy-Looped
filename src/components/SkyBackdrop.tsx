import { useEffect, useRef, useState } from "react";
import { Animated, AppState, Image, StyleSheet, View } from "react-native";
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
 * Legibility is law, so each sky is dimmed under a black veil tuned
 * to its own measured brightness — the blue morning deepest at
 * 0.58, the warm afternoon at 0.50, the storm night at 0.48 (its
 * cloud mass is mid-gray, not near-black) — while the sky stays
 * unmistakably present:
 * every frosted panel in the house blurs THIS sky behind it, so its
 * light and color genuinely pass through the glass. The mirror's
 * light (sheen, chrome lines, the slow sweep, the vignette) rides
 * over the sky, subtle, the way it rode over the black.
 */

export type SkyName = "morning" | "afternoon" | "night";

const SKIES: Record<SkyName, { source: number; dim: number }> = {
  morning: { source: require("../../assets/sky-morning.jpg"), dim: 0.58 },
  afternoon: { source: require("../../assets/sky-afternoon.jpg"), dim: 0.50 },
  // The storm photograph's cloud mass is mid-gray, not near-black —
  // measured behind body copy it ran twice as bright as the other
  // skies at a lighter veil, so the night veil is 0.48, bringing its
  // text ground in line with morning and afternoon while the clouds
  // stay unmistakably present through the glass.
  night: { source: require("../../assets/sky-night.jpg"), dim: 0.48 },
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
  const { source, dim } = SKIES[sky];
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      {/* Her word: the portrait-rotated sky stretches to fit the
          frame exactly — the whole photograph always visible,
          never cropped, never letterboxed. */}
      <Image source={source} style={StyleSheet.absoluteFill} resizeMode="stretch" accessible={false} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "#000000", opacity: dim }]} />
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

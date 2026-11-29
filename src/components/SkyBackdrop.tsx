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
 * THE VEIL (v25's opaque filter, deepened in v29 — the 2026
 * pass). Each sky lies under a near-opaque black veil so the
 * photograph survives only as the faintest texture — roughly
 * 5–7% of its light reaches the eye: morning 0.95 (the brightest
 * photograph needs the deepest veil), afternoon 0.94, night 0.93.
 * Each filter color carries a whisper of its sky's character
 * (morning cool blue-black, afternoon warm brown-black, night
 * neutral black). The v25 diagonal gloss and the mirror's moving
 * light (MirrorSurface) are RETIRED: the field is true black,
 * texture never picture, and nothing shines behind the pages.
 * The UI owns the frame; the sky is a whisper under it.
 */

export type SkyName = "morning" | "afternoon" | "night";

const SKIES: Record<SkyName, { source: number; filter: string; filterOpacity: number }> = {
  morning: { source: require("../../assets/sky-morning.jpg"), filter: "#04060B", filterOpacity: 0.95 },
  afternoon: { source: require("../../assets/sky-afternoon.jpg"), filter: "#0A0503", filterOpacity: 0.94 },
  night: { source: require("../../assets/sky-night.jpg"), filter: "#020203", filterOpacity: 0.93 },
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
      {/* The veil: near-opaque black, faintly tinted with its
          sky's character, so the photograph reads as texture
          only — a whisper of presence, never a picture. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: filter, opacity: filterOpacity }]} />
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

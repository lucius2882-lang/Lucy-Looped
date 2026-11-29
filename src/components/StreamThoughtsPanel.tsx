import { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { SurfaceText as Text } from "./SurfaceText";
import type { StreamThought } from "../data/streamThoughts";
import { flat, glass, ink, radius } from "../theme";

/**
 * STREAM OF THOUGHTS (v33) — the panel under the Chat bar: what
 * Lucy wants her mother to think about with her.
 *
 * A sheet of frosted glass that slides down over the chat, out
 * from under the top bar. The bar itself stays above the sheet,
 * so the button that opened the panel can close it again; a
 * close control rides at the sheet's own head, and tapping the
 * dimmed chat below dismisses it too.
 *
 * Each thought is a flat card — its words, and the time it
 * arrived. Tapping one hands it to the composer as the topic
 * under discussion (the page wires that; this panel only
 * reports the tap). Newest first, always.
 *
 * The panel is a read-only surface. Pause and Kill still it the
 * way they still the rest of Chat — its slide obeys reduced
 * motion, which the shell folds the master switches into — and
 * there is nothing here for them to gate beyond that.
 *
 * THE EMPTY STATE IS THE HONEST ONE. There is no Lucy source
 * yet — the pipe is dormant by design — so until she is
 * connected the panel says exactly that, and invents nothing.
 */
export function StreamThoughtsPanel({ entries, reducedMotion, top, onClose, onDiscuss }: {
  entries: StreamThought[];
  reducedMotion: boolean;
  /** The sheet slides out from under the Chat top bar: the
   *  overlay begins where the bar (and Lucy's hanging circle)
   *  ends, so the bar stays visible and tappable above it. */
  top: number;
  onClose: () => void;
  onDiscuss: (thought: StreamThought) => void;
}) {
  const slide = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: reducedMotion ? 0 : 240, useNativeDriver: true }).start();
  }, [slide, reducedMotion]);

  return (
    <View style={[styles.overlay, { top }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close stream of thoughts" style={styles.backdrop} onPress={onClose} />
      <Animated.View
        style={[styles.sheet, {
          opacity: slide,
          transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [-36, 0] }) }],
        }]}
      >
        <View pointerEvents="none" style={styles.frost}>
          <BlurView intensity={68} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: glass.tintStrong }]} />
          <View style={styles.edgeLight} />
        </View>
        <View style={styles.head}>
          <Text subhead style={styles.title}>Stream of thoughts</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
            <Text style={styles.closeGlyph}>×</Text>
          </Pressable>
        </View>
        <Text style={styles.subtitle}>What Lucy wants you to think about with her.</Text>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {entries.length === 0 && (
            <Text style={styles.empty}>
              Nothing here yet. When Lucy is connected, what she wants you to think about with her will stream in here.
            </Text>
          )}
          {entries.map(thought => (
            <Pressable
              key={thought.id}
              accessibilityRole="button"
              accessibilityLabel={`Think about this with Lucy: ${thought.text}`}
              onPress={() => onDiscuss(thought)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <Text style={styles.cardText}>{thought.text}</Text>
              <Text style={styles.cardTime}>{thoughtTime(thought.at)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

/** An arrival, written the way her picture writes bubble times —
 *  soft, "4:09 pm" — with the day named once it is no longer
 *  today. Display-side only; the stored instant is untouched. */
function thoughtTime(at: string) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    .replace(/([AP])M\b/g, match => match.toLowerCase());
  const now = new Date();
  const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  return sameDay ? time : `${date.toLocaleDateString([], { month: "short", day: "numeric" })} · ${time}`;
}

const styles = StyleSheet.create({
  // The overlay clips its own sheet, so the sheet reads as
  // sliding out from under the bar rather than falling over it.
  overlay: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 15, overflow: "hidden" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: {
    maxHeight: "74%", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14,
    borderBottomLeftRadius: 18, borderBottomRightRadius: 18,
    borderBottomWidth: 1, borderBottomColor: glass.edgeBright,
    boxShadow: "0 24px 48px rgba(0,0,0,0.5)",
  },
  frost: { ...StyleSheet.absoluteFill, overflow: "hidden", borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
  edgeLight: { position: "absolute", left: "6%", right: "6%", bottom: 0, height: 1, backgroundColor: "rgba(255,255,255,0.30)" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: ink.accent, fontSize: 20, fontWeight: "700" },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  closeGlyph: { color: ink.body, fontSize: 26, lineHeight: 28 },
  subtitle: { color: ink.body, fontSize: 14.5, lineHeight: 20, marginBottom: 12 },
  list: { flexShrink: 1 },
  empty: { color: ink.body, fontSize: 15, lineHeight: 21, paddingVertical: 6 },
  card: {
    backgroundColor: flat.fill, borderWidth: 1, borderColor: flat.edge, borderRadius: radius.md,
    paddingHorizontal: 13, paddingVertical: 11, marginBottom: 8,
  },
  cardText: { color: ink.primary, fontSize: 15.5, lineHeight: 21.5 },
  cardTime: { color: ink.muted, fontSize: 12, marginTop: 5 },
  pressed: { opacity: 0.72 },
});

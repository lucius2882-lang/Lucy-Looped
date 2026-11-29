import { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { SurfaceText as Text } from "./SurfaceText";
import type { Conversation } from "../data/conversations";
import { glass, ink, radius } from "../theme";

/**
 * The conversation history, as a sheet of frosted glass that slides
 * over the Chat page from the left: a deep blur with the page
 * ghosting through it, a bright edge where it meets the room.
 * Threads live on this device only; the drawer says so at its foot.
 * Reduced motion stills the slide.
 *
 * READ ALOUD LIVES HERE NOW (v34). When Search took the bar's
 * third slot, the funnel's toggle did not die — it moved into
 * this drawer as a labeled row at its top, above the conversation
 * list, wired to the same real speech state the bar read: the
 * page passes the toggle down, and the row speaks the active
 * conversation's latest message, or stops the reading, exactly
 * as the funnel did.
 */
export function HistoryDrawer({ threads, activeId, reducedMotion, readAloud, onClose, onCreate, onSelect }: {
  threads: Conversation[];
  activeId?: string | null;
  reducedMotion: boolean;
  readAloud?: { speaking: boolean; disabled: boolean; onToggle: () => void };
  onClose: () => void;
  onCreate: () => void;
  onSelect: (id: string) => void;
}) {
  const slide = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: reducedMotion ? 0 : 240, useNativeDriver: true }).start();
  }, [slide, reducedMotion]);

  return (
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close conversation history" style={styles.backdrop} onPress={onClose} />
      <Animated.View
        style={[styles.panel, {
          opacity: slide,
          transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-36, 0] }) }],
        }]}
      >
        <View pointerEvents="none" style={styles.frost}>
          <BlurView intensity={68} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: glass.tintStrong }]} />
          <View style={styles.edgeLight} />
        </View>
        <View style={styles.head}>
          <Text subhead style={styles.title}>Conversations</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
            <Text style={styles.closeGlyph}>×</Text>
          </Pressable>
        </View>
        {readAloud && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={readAloud.speaking ? "Stop reading" : "Read aloud"}
            accessibilityState={{ disabled: readAloud.disabled, selected: readAloud.speaking }}
            disabled={readAloud.disabled}
            onPress={readAloud.onToggle}
            style={({ pressed }) => [styles.readRow, readAloud.speaking && styles.readRowActive, (readAloud.disabled || pressed) && styles.pressed]}
          >
            <Text style={[styles.readLabel, readAloud.speaking && styles.readLabelActive]}>
              {readAloud.speaking ? "Stop reading" : "Read aloud"}
            </Text>
            <Text style={styles.readState}>{readAloud.speaking ? "Reading" : "Latest message"}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={onCreate} style={({ pressed }) => [styles.newRow, pressed && styles.pressed]}>
          <Text style={styles.newLabel}>＋ New conversation</Text>
        </Pressable>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {threads.length === 0 && <Text style={styles.empty}>No conversations yet. What you write stays on this device.</Text>}
          {threads.map(thread => {
            const active = thread.id === activeId;
            return (
              <Pressable
                key={thread.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => onSelect(thread.id)}
                style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && styles.pressed]}
              >
                <Text numberOfLines={1} style={[styles.rowTitle, active && styles.rowTitleActive]}>{thread.title}</Text>
                <Text style={styles.rowMeta}>{thread.messages.length} {thread.messages.length === 1 ? "message" : "messages"}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Text style={styles.foot}>History stays on this device.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 20, flexDirection: "row" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.45)" },
  panel: {
    width: "78%", maxWidth: 320, height: "100%", paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14,
    borderRightWidth: 1, borderRightColor: glass.edgeBright,
    boxShadow: "24px 0 48px rgba(0,0,0,0.5)",
  },
  frost: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  edgeLight: { position: "absolute", right: 0, top: "6%", bottom: "6%", width: 1, backgroundColor: "rgba(255,255,255,0.30)" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  title: { color: ink.accent, fontSize: 20, fontWeight: "700" },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  closeGlyph: { color: ink.body, fontSize: 26, lineHeight: 28 },
  newRow: {
    minHeight: 46, justifyContent: "center", paddingHorizontal: 12, marginBottom: 8,
    borderRadius: radius.sm, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge,
  },
  newLabel: { color: ink.accent, fontSize: 15, fontWeight: "600" },
  // The Read aloud row (v34): the funnel's toggle, seated at the
  // drawer's top in the same dress as the New row, its state word
  // at its right — Reading while she speaks, the promise of the
  // latest message while she is quiet.
  readRow: {
    minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 12, marginBottom: 8,
    borderRadius: radius.sm, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge,
  },
  readRowActive: { borderColor: glass.edgeBright, backgroundColor: "rgba(255,255,255,0.10)" },
  readLabel: { color: ink.primary, fontSize: 15, fontWeight: "600" },
  readLabelActive: { color: ink.accent },
  readState: { color: ink.muted, fontSize: 12.5 },
  list: { flex: 1 },
  empty: { color: ink.body, fontSize: 15, lineHeight: 21, paddingVertical: 10 },
  row: { paddingHorizontal: 12, paddingVertical: 11, borderRadius: radius.sm, marginBottom: 4 },
  rowActive: { backgroundColor: "rgba(255,255,255,0.08)" },
  rowTitle: { color: ink.primary, fontSize: 16, fontWeight: "600" },
  rowTitleActive: { color: ink.accent },
  rowMeta: { color: ink.muted, fontSize: 12.5, marginTop: 2 },
  foot: { color: ink.muted, fontSize: 12, paddingTop: 10 },
  pressed: { opacity: 0.72 },
});

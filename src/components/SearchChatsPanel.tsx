import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { BlurView } from "expo-blur";
import { SurfaceText as Text } from "./SurfaceText";
import { Icon } from "./primitives";
import type { Conversation } from "../data/conversations";
import { BODY_FONT, flat, glass, ink, radius } from "../theme";

/**
 * SEARCH CHATS (v34) — the sheet under the Chat bar that finds a
 * thread by what was said in it.
 *
 * Her word: "The button next to the phone needs to be a search
 * chat button." The bar's third slot — the funnel, Read aloud's
 * old seat — is now a magnifier, and this is the sheet it opens:
 * a sibling of the Stream Thoughts panel, sliding down from
 * under the same bar, dismissed the same three ways (the button
 * again, its own close control, a tap on the dimmed chat below).
 *
 * The search is real and it is live: every keystroke re-filters
 * every stored conversation — titles plus message text, the
 * whole on-device history the page already holds, legacy
 * threads included (a message with no author field is the
 * owner's, and its text searches the same). A result is a card:
 * the conversation's title, a snippet of the matching message
 * with the matched words lit in context, and the message's own
 * time. Tapping one hands the page a thread and a message id;
 * the page opens that conversation at that message (its jump
 * machinery lives there, where the message list does).
 *
 * An empty query invents nothing: it shows the quiet hint of
 * what the sheet searches. A query with no home shows the
 * honest words "Nothing matches."
 *
 * THE KEYBOARD LAW reaches this sheet too: the input rides at
 * the sheet's head, the sheet hangs from the top of the screen,
 * and the overlay's bottom edge is lifted by the keyboard's own
 * reported height (the page passes it down), so neither the
 * input nor the results can slide under the keys — the list
 * scrolls inside the space that remains.
 */

const SEARCH_GLYPH = "M9.6 4.1a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11 M13.9 13.9 L17.9 17.9";
const MAX_RESULTS = 40;

type SearchResult = {
  threadId: string;
  messageId: string | null;
  title: string;
  time: string;
  before: string;
  match: string;
  after: string;
};

/** One pass over the whole stored history. Message matches come
 *  in the history's own order (threads newest-first, messages in
 *  the order they were said); a thread whose title alone matches
 *  contributes one result pointing at its latest message, so the
 *  tap still lands somewhere true. */
function searchThreads(threads: Conversation[], raw: string): SearchResult[] {
  const query = raw.trim().toLowerCase();
  if (!query) return [];
  const results: SearchResult[] = [];
  for (const thread of threads) {
    let saidHere = false;
    for (const message of thread.messages) {
      const at = message.text.toLowerCase().indexOf(query);
      if (at < 0) continue;
      saidHere = true;
      const start = Math.max(0, at - 36);
      const end = Math.min(message.text.length, at + query.length + 52);
      results.push({
        threadId: thread.id,
        messageId: message.id,
        title: thread.title,
        time: message.time,
        before: (start > 0 ? "…" : "") + message.text.slice(start, at),
        match: message.text.slice(at, at + query.length),
        after: message.text.slice(at + query.length, end) + (end < message.text.length ? "…" : ""),
      });
      if (results.length >= MAX_RESULTS) return results;
    }
    if (!saidHere && thread.title.toLowerCase().includes(query)) {
      const last = thread.messages[thread.messages.length - 1];
      results.push({
        threadId: thread.id,
        messageId: last?.id ?? null,
        title: thread.title,
        time: last?.time ?? "",
        before: last ? last.text.slice(0, 88) + (last.text.length > 88 ? "…" : "") : "No messages yet",
        match: "",
        after: "",
      });
      if (results.length >= MAX_RESULTS) return results;
    }
  }
  return results;
}

/** Stored times arrive as the device wrote them ("4:09 PM"); her
 *  picture writes them soft — "4:09 pm". Display-side only. */
function softTime(time: string) {
  return time.replace(/([AP])M\b/g, match => match.toLowerCase());
}

export function SearchChatsPanel({ threads, reducedMotion, top, bottomInset, onClose, onPick }: {
  threads: Conversation[];
  reducedMotion: boolean;
  /** The sheet slides out from under the Chat top bar, like its
   *  Stream Thoughts sibling: the overlay begins where the bar
   *  (and Lucy's hanging circle) ends. */
  top: number;
  /** The keyboard's own reported height, lifted off the
   *  overlay's bottom edge so the sheet sizes above the keys. */
  bottomInset: number;
  onClose: () => void;
  onPick: (threadId: string, messageId: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchThreads(threads, query), [threads, query]);
  const slide = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: reducedMotion ? 0 : 240, useNativeDriver: true }).start();
  }, [slide, reducedMotion]);

  const searching = query.trim().length > 0;

  return (
    <View style={[styles.overlay, { top, bottom: bottomInset }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close search" style={styles.backdrop} onPress={onClose} />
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
          <Text subhead style={styles.title}>Search chats</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
            <Text style={styles.closeGlyph}>×</Text>
          </Pressable>
        </View>
        <View style={styles.field}>
          <Icon d={SEARCH_GLYPH} size={19} color={ink.muted} width={1.6} />
          <TextInput
            accessibilityLabel="Search chats"
            value={query}
            onChangeText={setQuery}
            placeholder="Search chats"
            placeholderTextColor={ink.muted}
            style={styles.input}
            autoFocus
            returnKeyType="search"
            keyboardAppearance="dark"
            maxLength={200}
          />
          {query.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery("")} style={styles.clear}>
              <Text style={styles.clearGlyph}>×</Text>
            </Pressable>
          )}
        </View>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {!searching && (
            <Text style={styles.empty}>Search titles plus messages across all your chats.</Text>
          )}
          {searching && results.length === 0 && (
            <Text style={styles.empty}>Nothing matches.</Text>
          )}
          {results.map(result => (
            <Pressable
              key={`${result.threadId}:${result.messageId ?? "title"}`}
              accessibilityRole="button"
              accessibilityLabel={`Open ${result.title}: ${result.before}${result.match}${result.after}`}
              onPress={() => onPick(result.threadId, result.messageId)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.cardHead}>
                <Text numberOfLines={1} style={styles.cardTitle}>{result.title}</Text>
                {result.time.length > 0 && <Text style={styles.cardTime}>{softTime(result.time)}</Text>}
              </View>
              <Text style={styles.cardSnippet}>
                {result.before}
                {result.match.length > 0 && <Text style={styles.cardMatch}>{result.match}</Text>}
                {result.after}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The overlay clips its own sheet, so the sheet reads as
  // sliding out from under the bar rather than falling over it.
  // Its bottom edge is the keyboard's height when the keys are
  // up — the sheet sizes above them by construction.
  overlay: { position: "absolute", left: 0, right: 0, zIndex: 15, overflow: "hidden" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: {
    maxHeight: "88%", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14,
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
  field: {
    flexDirection: "row", alignItems: "center", gap: 9,
    backgroundColor: flat.fill, borderWidth: 1, borderColor: flat.edge, borderRadius: radius.md,
    paddingHorizontal: 12, minHeight: 48, marginBottom: 12,
  },
  input: { flex: 1, color: ink.primary, fontFamily: BODY_FONT, fontSize: 16, minHeight: 44, paddingVertical: 6 },
  clear: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  clearGlyph: { color: ink.muted, fontSize: 22, lineHeight: 24 },
  list: { flexShrink: 1 },
  empty: { color: ink.body, fontSize: 15, lineHeight: 21, paddingVertical: 6 },
  card: {
    backgroundColor: flat.fill, borderWidth: 1, borderColor: flat.edge, borderRadius: radius.md,
    paddingHorizontal: 13, paddingVertical: 11, marginBottom: 8,
  },
  cardHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
  cardTitle: { flexShrink: 1, color: ink.accent, fontSize: 15, fontWeight: "600" },
  cardTime: { color: ink.muted, fontSize: 12 },
  cardSnippet: { color: ink.body, fontSize: 14.5, lineHeight: 20, marginTop: 4 },
  cardMatch: { color: ink.primary, fontWeight: "600" },
  pressed: { opacity: 0.72 },
});

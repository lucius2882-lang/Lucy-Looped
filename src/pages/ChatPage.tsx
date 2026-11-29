import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Alert, Animated, Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View,
} from "react-native";
import { CameraView, type CameraType } from "expo-camera";
import Svg, { Path } from "react-native-svg";
import { SurfaceText as Text } from "../components/SurfaceText";
import { LucyBubble } from "../components/LucyBubble";
import { HistoryDrawer } from "../components/HistoryDrawer";
import { StreamThoughtsPanel } from "../components/StreamThoughtsPanel";
import { SearchChatsPanel } from "../components/SearchChatsPanel";
import { GlassFill } from "../components/Glass";
import { Icon } from "../components/primitives";
import type { useConversations } from "../data/conversations";
import { useStreamThoughts, type StreamThought } from "../data/streamThoughts";
import { useCameraGate, useMicrophone } from "../hooks/useSenses";
import { BODY_FONT, glass, ink, radius } from "../theme";
import type { LucyMood } from "../types";

/**
 * CHAT, AS SHE COMPOSED IT (v32 — her reference image is the layout
 * authority: "Make the chat window look just like this"). The page
 * is her picture, made real:
 *
 * - A dark top bar with rounded bottom corners carries four slots.
 *   Far left, the button that opens the list of chats hidden on the
 *   side (her explicit reminder — the drawer's button, wearing a
 *   list glyph in the gear's old slot). Then STREAM THOUGHTS (v33,
 *   below). Then SEARCH (v34, below). Far right, the phone: it
 *   starts the call, and ends it while one is live.
 * - LUCY'S CIRCLE overlaps the bar at its center, hanging below its
 *   bottom edge — a thick white ring, Lucy herself inside it, in
 *   her bowl, living loop and all. "Circle at the top is where
 *   Lucy goes." Tapping her starts the call, as everywhere.
 * - Her messages sit RIGHT in filled purple bubbles (the violet
 *   family of the house, deepened to #7C3AED so white text stays
 *   legible); Lucy's sit LEFT in dark near-black bubbles. Every
 *   bubble carries its timestamp INSIDE, at the lower right, in a
 *   softened tone of its own text color. (The shell has no Lucy
 *   reply source yet — the pipe is dormant by design — so in live
 *   use the stream is the owner's until Lucy is connected; the
 *   left treatment is hers, ready, and the message model carries
 *   the author to prove it.)
 * - The composer is a full-width dark pill: emoji face at her
 *   left inside, "Type a message", paperclip and camera at her
 *   right inside (the camera toggles the real front-camera
 *   preview in the call area; the paperclip and the emoji ride
 *   as quiet glyphs, as her picture shows them — this shell gives
 *   them no invented function). OUTSIDE the pill, the big round
 *   purple button, softly glowing: a microphone when the pill is
 *   empty (it starts the call, the shell's voice route), a send
 *   arrow the moment it holds text.
 * - The old left rail is superseded by this composition; nothing
 *   real was lost. History plus New live in the drawer, Call on
 *   the phone — and while a call is live a strip of the old call
 *   stack (Front, Back, Mute, Record, Silence, End call) rides
 *   above the composer. The one rail item not carried over is
 *   Share, which was a permanently disabled placeholder and
 *   never a function.
 *
 * THE KEYBOARD LAW (v25, her word: "When you go to write the
 * keyboard covers the text being typed") stands untouched: the
 * page takes the keyboard's own reported height as bottom
 * padding, so the composer and the words being typed ride above
 * the keys and the message list shrinks in the space that remains.
 *
 * STREAM THOUGHTS (v33 — her words: "Make the buttons at top of
 * chat more useful... some things at the top could include stream
 * thoughts. That could be so I can see what she wants me to think
 * about with her"). The bar's second slot is now that button: a
 * thought bubble with a spark in it, opening a sheet that slides
 * down from under the bar and holds what Lucy wants her mother
 * to think about with her. A small violet dot rides the button
 * while unviewed thoughts wait — real state from the store
 * (src/data/streamThoughts.ts), never a decoration — and opening
 * the panel marks them seen, so the dot clears. Tapping a thought
 * closes the sheet and lands the thought, quoted, in the composer
 * of the active conversation: the topic under discussion, ready
 * for her words around it. The call button did not move — she
 * likes where it sits. Her status mark left its slot for the
 * stream button: Lucy's live light now rides her circle itself,
 * a small dot set into the ring's lower edge, lit purple while a
 * call is live or she is speaking, dim otherwise — the same real
 * state the flame read. The store is a plug-ready socket: today
 * it is empty and the panel says so honestly; when Lucy is
 * connected, her thoughts arrive through it.
 *
 * SEARCH (v34 — her word: "The button next to the phone needs
 * to be a search chat button"). The funnel's slot is now a
 * magnifier opening the Search sheet (SearchChatsPanel): a live
 * filter over every stored conversation, titles plus message
 * text. A tapped result opens its thread and lands on the very
 * message that matched — each bubble reports its own laid-out
 * position as it renders, the page scrolls to the measured
 * offset, and the bubble wears a violet highlight until the
 * moment passes. Read aloud did not die with its slot: its
 * toggle moved into the drawer as a labeled row at its top,
 * wired to the same speech state. The phone did not move — she
 * likes where it sits, and it sits there still.
 */

const PURPLE = "#8B5CF6";
const PURPLE_DEEP = "#7C3AED";
const PURPLE_SOFT = "#A78BFA";

const GLYPHS: Record<string, string> = {
  // The list of chats: three ruled lines with their dots.
  chats: "M7.2 5.4 H17 M7.2 10 H17 M7.2 14.6 H13 M3.9 5.4 H4 M3.9 10 H4 M3.9 14.6 H4",
  // Stream thoughts: a speech bubble, and inside it a spark —
  // a thought, lit. In the bar's own stroke language.
  thoughts: "M4.2 3.1 H15.8 A2.4 2.4 0 0 1 18.2 5.5 V11.7 A2.4 2.4 0 0 1 15.8 14.1 H10 L6.4 17.3 V14.1 H4.2 A2.4 2.4 0 0 1 1.8 11.7 V5.5 A2.4 2.4 0 0 1 4.2 3.1 Z M10 5.4 L10.85 7.65 L13.1 8.5 L10.85 9.35 L10 11.6 L9.15 9.35 L6.9 8.5 L9.15 7.65 Z",
  // Search: a magnifier — the circle, and its handle reaching
  // down-right, in the bar's own stroke language.
  search: "M9.6 4.1a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11 M13.9 13.9 L17.9 17.9",
  emoji: "M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M7.2 8.8 H7.25 M12.8 8.8 H12.85 M6.8 12.1a4.4 4.4 0 0 0 6.4 0",
  paperclip: "M15.2 8.4 L9.1 14.5a3.18 3.18 0 0 1-4.5-4.5 L11 3.6a4.77 4.77 0 1 1 6.75 6.75 L11.6 16.9a3.18 3.18 0 0 1-4.5-4.5 L13.2 6.3",
  camera: "M3.5 7.6 A1.6 1.6 0 0 1 5.1 6 H6.9 L8.1 4.1 H11.9 L13.1 6 H14.9 A1.6 1.6 0 0 1 16.5 7.6 V14.9 A1.6 1.6 0 0 1 14.9 16.5 H5.1 A1.6 1.6 0 0 1 3.5 14.9 Z M10 13.4 a2.8 2.8 0 1 0 0-5.6 a2.8 2.8 0 0 0 0 5.6",
};

/** The handset, filled as her picture draws it. */
function PhoneGlyph({ active }: { active: boolean }) {
  return (
    <Svg accessible={false} width={25} height={25} viewBox="0 0 20 20">
      <Path
        d="M4 2.5h3l1.6 4.6L6.2 8.6a12.5 12.5 0 0 0 5.2 5.2l1.5-2.4 4.6 1.6v3a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 2 4.6a2 2 0 0 1 2-2.1z"
        fill={active ? PURPLE_SOFT : "#F2F3F5"}
      />
    </Svg>
  );
}

/** The microphone on the round button, white on purple. */
function MicGlyph() {
  return (
    <Svg accessible={false} width={27} height={27} viewBox="0 0 20 20">
      <Path
        d="M10 2.6a1.9 1.9 0 0 1 1.9 1.9v4.7a1.9 1.9 0 1 1-3.8 0V4.5A1.9 1.9 0 0 1 10 2.6z M5.7 8.4a4.3 4.3 0 0 0 8.6 0 M10 12.7v3.1 M7.3 17.6h5.4"
        fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

/** The send arrow-plane on the round button, white on purple. */
function SendGlyph() {
  return (
    <Svg accessible={false} width={25} height={25} viewBox="0 0 20 20">
      <Path
        d="M17.6 2.4 L9.2 10.8 M17.6 2.4 L12.9 17.6 L9.2 10.8 L2.4 7.6 Z"
        fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function CallChip({ label, selected = false, disabled = false, onPress }: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, (disabled || pressed) && styles.pressed]}
    >
      <GlassFill intensity={34} radius={radius.sm} />
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>{label}</Text>
    </Pressable>
  );
}

type Chat = ReturnType<typeof useConversations>;

/** Stored times arrive as the device wrote them ("4:09 PM"); her
 *  picture writes them soft — "4:09 pm". Display-side only; the
 *  stored string is never rewritten. */
function softTime(time: string) {
  return time.replace(/([AP])M\b/g, match => match.toLowerCase());
}

export function ChatPage({ chat, mood, pulse, speak, stopSpeech, callActive, halted, onReport, onStartCall, onEndCall }: {
  chat: Chat;
  mood: LucyMood;
  pulse: Animated.Value;
  speak: (message: string) => void;
  stopSpeech: () => void;
  callActive: boolean;
  halted: boolean;
  onReport: (report: { camera: boolean; recording: boolean }) => void;
  onStartCall: () => void;
  onEndCall: () => void;
}) {
  const { messages, draft, setDraft } = chat;
  const stream = useStreamThoughts();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [thoughtsOpen, setThoughtsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Search's landing (v34): the matched bubble wears a violet
  // highlight while highlightId names it — real state, cleared
  // by its timer — and a pending jump waits for the target
  // bubble to report its laid-out position (each bubble records
  // its own offset as it renders; a freshly opened thread's
  // bubbles report as they mount). While a jump is pending the
  // page's usual settle-at-the-end is suppressed, so the landing
  // is the last word.
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const bubbleOffsets = useRef(new Map<string, number>());
  const pendingJump = useRef<string | null>(null);
  const jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A landing's guard window: the highlight's own border makes
  // the content breathe once after the scroll, and the list's
  // settle-at-the-end must not answer that breath. For a short
  // window after a landing, it does not.
  const landedUntil = useRef(0);
  const [facing, setFacing] = useState<CameraType | null>(null);
  const [muted, setMuted] = useState(false);
  const [silenced, setSilenced] = useState(false);
  const cameraGate = useCameraGate();
  const microphone = useMicrophone();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { speaking, reducedMotion } = mood;

  useEffect(() => {
    if (messages.length === 0) return;
    if (pendingJump.current || Date.now() < landedUntil.current) return;
    const frame = requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: false }));
    return () => cancelAnimationFrame(frame);
  }, [messages]);

  // The keyboard law, wired: iOS announces before it moves
  // (keyboardWillShow/Hide), Android after (Did) — listen to both,
  // each platform fires only its own pair. The height the keyboard
  // itself reports is the padding the screen takes, so the composer
  // rides above the keys by construction; the list scrolls to its
  // end as the space shrinks.
  useEffect(() => {
    const show = (height: number) => {
      setKeyboardHeight(height);
      requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: false }));
    };
    const subscriptions = [
      Keyboard.addListener("keyboardWillShow", event => show(event.endCoordinates.height)),
      Keyboard.addListener("keyboardDidShow", event => show(event.endCoordinates.height)),
      Keyboard.addListener("keyboardWillHide", () => setKeyboardHeight(0)),
      Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0)),
    ];
    return () => subscriptions.forEach(subscription => subscription.remove());
  }, []);

  useEffect(() => {
    if (!callActive) setFacing(null);
  }, [callActive]);

  // The master switches reach this page too: a pause or a kill
  // drops the call camera and stops any recording on the spot.
  // (A kill also ends the call itself — the shell does that.)
  const microphoneRef = useRef(microphone);
  microphoneRef.current = microphone;
  useEffect(() => {
    if (!halted) return;
    setFacing(null);
    if (microphoneRef.current.mic) void microphoneRef.current.toggle(false);
  }, [halted]);

  // True-state reporting for the master switches' Observed word:
  // the call camera and the recorder, as they truly are, on every
  // change — and all stopped when the page unmounts.
  const reportRef = useRef(onReport);
  reportRef.current = onReport;
  useEffect(() => {
    reportRef.current({ camera: facing !== null, recording: microphone.mic });
  }, [facing, microphone.mic]);
  useEffect(() => () => {
    reportRef.current({ camera: false, recording: false });
  }, []);

  const changeConversation = (id?: string) => {
    setHistoryOpen(false);
    stopSpeech();
    onEndCall();
    // The old thread's measured offsets die with it — the new
    // thread's bubbles report their own as they render.
    bubbleOffsets.current.clear();
    if (id) chat.select(id);
    else chat.start();
  };

  // Stream Thoughts, from the bar: opening the panel is what
  // marks the waiting thoughts seen — the badge dot is real
  // state from the store, and this is the act that clears it.
  const toggleThoughts = () => {
    if (thoughtsOpen) {
      setThoughtsOpen(false);
      return;
    }
    Keyboard.dismiss();
    setSearchOpen(false);
    setThoughtsOpen(true);
    stream.markAllSeen();
  };

  // Search, from the bar (v34): one sheet at a time — opening
  // search folds the thoughts panel away. The sheet's own input
  // raises the keyboard; the page's keyboard law sizes the
  // sheet above it.
  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      return;
    }
    setThoughtsOpen(false);
    setSearchOpen(true);
  };

  // The landing: scroll to the matched bubble's measured offset
  // (a breath of room above it, so it lands under her eyes, not
  // under the bar) and light it until its moment passes.
  const landOnMessage = (messageId: string, offset: number) => {
    pendingJump.current = null;
    landedUntil.current = Date.now() + 900;
    if (jumpTimer.current) { clearTimeout(jumpTimer.current); jumpTimer.current = null; }
    scroll.current?.scrollTo({ y: Math.max(0, offset - 110), animated: !reducedMotion });
    setHighlightId(messageId);
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlightId(null), 2600);
  };

  // Every bubble reports its laid-out position as it renders;
  // when the report belongs to a pending jump, the jump lands.
  const noteBubbleOffset = (messageId: string, offset: number) => {
    bubbleOffsets.current.set(messageId, offset);
    if (pendingJump.current === messageId) landOnMessage(messageId, offset);
  };

  // A tapped search result: the sheet closes, its thread opens
  // (the drawer's own changing of the guard — speech stops, a
  // live call ends — when it is a different thread), and the
  // list lands on the matched message. If the bubble's offset
  // is already measured, the landing is immediate; if the
  // thread was just opened, its bubbles report as they mount
  // and the landing follows. Should no report arrive — a
  // safeguard, not an expectation — the jump gives up its
  // claim and the list settles at its end, the thread open,
  // the highlight still on the message it names.
  const pickSearchResult = (threadId: string, messageId: string | null) => {
    setSearchOpen(false);
    Keyboard.dismiss();
    if (messageId) {
      pendingJump.current = messageId;
      setHighlightId(messageId);
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
      highlightTimer.current = setTimeout(() => setHighlightId(null), 2600);
      if (jumpTimer.current) clearTimeout(jumpTimer.current);
      jumpTimer.current = setTimeout(() => {
        if (pendingJump.current === messageId) {
          pendingJump.current = null;
          scroll.current?.scrollToEnd({ animated: false });
        }
      }, 1200);
    }
    if (threadId !== chat.active?.id) {
      changeConversation(threadId);
    } else if (messageId) {
      const offset = bubbleOffsets.current.get(messageId);
      if (offset !== undefined) landOnMessage(messageId, offset);
    }
  };

  // A tapped thought becomes the topic under discussion: the
  // sheet closes, and the thought lands in the active
  // conversation's composer, quoted — her words go around it.
  const discussThought = (thought: StreamThought) => {
    setThoughtsOpen(false);
    setDraft(`“${thought.text}”`);
  };

  const toggleFacing = (next: CameraType) => {
    if (facing === next) {
      setFacing(null);
      return;
    }
    void cameraGate.ensure(() => setFacing(next));
  };

  // The camera inside the pill toggles the front preview in the
  // call area. Outside a call it does the one thing that can show
  // her a preview: it starts the call and opens the front camera.
  const togglePillCamera = () => {
    if (!callActive) {
      onStartCall();
      void cameraGate.ensure(() => setFacing("front"));
      return;
    }
    toggleFacing("front");
  };

  const toggleRecord = () => {
    if (microphone.mic) void microphone.toggle(false);
    else if (!muted) void microphone.toggle(true);
  };

  const toggleMute = () => {
    setMuted(value => {
      if (!value && microphone.mic) void microphone.toggle(false);
      return !value;
    });
  };

  const toggleSilence = () => {
    if (!silenced) stopSpeech();
    setSilenced(value => !value);
  };

  const lastMessage = messages[messages.length - 1];
  const hasText = draft.trim().length > 0;
  const live = callActive || speaking;

  return (
    <View style={[styles.screen, keyboardHeight > 0 && { paddingBottom: keyboardHeight }]}>
      {/* Her top bar, with Lucy's circle hanging off its heart. */}
      <View style={styles.header}>
        <View style={styles.bar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open chats"
            onPress={() => { Keyboard.dismiss(); setHistoryOpen(true); }}
            style={({ pressed }) => [styles.slot, styles.slotChats, pressed && styles.pressed]}
          >
            <View style={styles.chatsRing}>
              <Icon d={GLYPHS.chats} size={23} color="#F2F3F5" width={1.6} />
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={stream.unseenCount > 0 ? `Stream thoughts, ${stream.unseenCount} waiting` : "Stream thoughts"}
            accessibilityState={{ expanded: thoughtsOpen }}
            onPress={toggleThoughts}
            style={({ pressed }) => [styles.slot, styles.slotThoughts, pressed && styles.pressed]}
          >
            <Icon d={GLYPHS.thoughts} size={26} color={thoughtsOpen ? PURPLE_SOFT : "#F2F3F5"} width={1.5} />
            {stream.unseenCount > 0 && <View style={styles.badgeDot} />}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search chats"
            accessibilityState={{ expanded: searchOpen }}
            onPress={toggleSearch}
            style={({ pressed }) => [styles.slot, styles.slotSearch, pressed && styles.pressed]}
          >
            <Icon d={GLYPHS.search} size={24} color={searchOpen ? PURPLE_SOFT : "#F2F3F5"} width={1.6} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={callActive ? "End call" : "Call Lucy"}
            accessibilityState={{ selected: callActive }}
            onPress={callActive ? onEndCall : onStartCall}
            style={({ pressed }) => [styles.slot, styles.slotPhone, pressed && styles.pressed]}
          >
            <PhoneGlyph active={callActive} />
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Call Lucy"
          onPress={onStartCall}
          style={({ pressed }) => [styles.circleWrap, pressed && styles.pressed]}
        >
          <View style={styles.circle}>
            <LucyBubble pulse={pulse} {...mood} />
          </View>
          {/* Her live light, moved onto the circle itself (v33):
              a small dot set into the ring's lower edge — lit
              purple while a call is live or she is speaking, dim
              otherwise. The same real state the bar's flame read,
              riding her face now instead of a slot of its own. */}
          <View
            accessible
            accessibilityLabel={live ? "Lucy is live" : "Lucy is quiet"}
            style={[styles.statusDot, live ? styles.statusDotLit : styles.statusDotDim]}
          />
        </Pressable>
      </View>

      {chat.storageFailed && (
        <Text style={styles.storageNote}>History could not be saved on this device</Text>
      )}

      {callActive && facing && (
        <View style={styles.previewWrap}>
          <CameraView
            key={facing}
            style={styles.cameraPreview}
            facing={facing}
            onMountError={({ message }) => { setFacing(null); Alert.alert("Camera unavailable", message); }}
          />
          <Text style={styles.previewNote}>Camera stays on this device.</Text>
        </View>
      )}

      <ScrollView
        ref={scroll}
        style={styles.window}
        contentContainerStyle={styles.windowContent}
        onContentSizeChange={() => { if (messages.length > 0 && !speaking && !pendingJump.current && Date.now() >= landedUntil.current) scroll.current?.scrollToEnd({ animated: false }); }}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 && !callActive && (
          <View style={styles.welcome}>
            <Text style={styles.welcomeText}>Start a conversation</Text>
          </View>
        )}
        {messages.map(message => {
          const hers = message.from === "lucy";
          return (
            <View
              key={message.id}
              onLayout={event => noteBubbleOffset(message.id, event.nativeEvent.layout.y)}
              style={[styles.bubble, hers ? styles.bubbleLucy : styles.bubbleOwner, message.id === highlightId && styles.bubbleHighlight]}
            >
              <View style={styles.bubbleInner}>
                <Text style={[styles.messageText, hers ? styles.messageTextLucy : styles.messageTextOwner]}>{message.text}</Text>
                <Text style={[styles.messageTime, hers ? styles.messageTimeLucy : styles.messageTimeOwner]}>{softTime(message.time)}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {callActive && (
        <View style={styles.callStrip}>
          <CallChip label="Front" disabled={halted || cameraGate.pending} selected={facing === "front"} onPress={() => toggleFacing("front")} />
          <CallChip label="Back" disabled={halted || cameraGate.pending} selected={facing === "back"} onPress={() => toggleFacing("back")} />
          <CallChip label={muted ? "Unmute" : "Mute"} selected={muted} onPress={toggleMute} />
          <CallChip label={microphone.mic ? "Stop rec" : "Record"} selected={microphone.mic} disabled={halted || microphone.pending || muted} onPress={toggleRecord} />
          <CallChip label="Silence" selected={silenced} onPress={toggleSilence} />
          <CallChip label="End call" disabled={cameraGate.pending} onPress={onEndCall} />
        </View>
      )}

      <View style={styles.composerRow}>
        <View style={styles.pill}>
          <GlassFill intensity={54} radius={999} />
          <View style={styles.pillInner}>
            <Icon d={GLYPHS.emoji} size={25} color={PURPLE} width={1.5} />
            <TextInput
              accessibilityLabel="Type a message"
              value={draft}
              onChangeText={setDraft}
              maxLength={4000}
              placeholder="Type a message"
              placeholderTextColor={ink.muted}
              style={styles.input}
              multiline
              keyboardAppearance="dark"
            />
            <Icon d={GLYPHS.paperclip} size={23} color={PURPLE} width={1.5} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle front camera preview"
              accessibilityState={{ disabled: cameraGate.pending, selected: facing === "front" }}
              disabled={cameraGate.pending}
              onPress={togglePillCamera}
              style={({ pressed }) => [styles.pillCamera, pressed && styles.pressed]}
            >
              <Icon d={GLYPHS.camera} size={24} color={facing === "front" ? PURPLE_SOFT : PURPLE} width={1.5} />
            </Pressable>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasText ? "Send message" : "Start a voice call"}
          accessibilityState={{ disabled: hasText && !chat.ready }}
          onPress={hasText ? chat.send : onStartCall}
          style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
        >
          {hasText ? <SendGlyph /> : <MicGlyph />}
        </Pressable>
      </View>

      {thoughtsOpen && (
        <StreamThoughtsPanel
          entries={stream.entries}
          reducedMotion={reducedMotion}
          top={134}
          onClose={() => setThoughtsOpen(false)}
          onDiscuss={discussThought}
        />
      )}

      {searchOpen && (
        <SearchChatsPanel
          threads={chat.threads}
          reducedMotion={reducedMotion}
          top={134}
          bottomInset={keyboardHeight}
          onClose={() => setSearchOpen(false)}
          onPick={pickSearchResult}
        />
      )}

      {historyOpen && (
        <HistoryDrawer
          threads={chat.threads}
          activeId={chat.active?.id}
          reducedMotion={reducedMotion}
          readAloud={{
            speaking,
            disabled: messages.length === 0 || silenced,
            onToggle: () => { if (speaking) stopSpeech(); else if (lastMessage) speak(lastMessage.text); },
          }}
          onClose={() => setHistoryOpen(false)}
          onCreate={() => changeConversation()}
          onSelect={changeConversation}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The Chat screen is not a scrolling page, so its dock clearance
  // is carried here instead: the composer row finishes above the
  // floating tab dock, never beneath it.
  screen: {
    flex: 1, width: "100%", maxWidth: 680, alignSelf: "center",
    flexDirection: "column", paddingBottom: 92,
  },
  // The header block reserves the bar plus the part of Lucy's
  // circle that hangs below it, so the messages begin under her.
  header: { height: 134, position: "relative" },
  bar: {
    position: "absolute", top: 0, left: 0, right: 0, height: 70,
    backgroundColor: "#1F232C",
    borderBottomLeftRadius: 22, borderBottomRightRadius: 22,
    boxShadow: "0 12px 28px rgba(0,0,0,0.45)",
  },
  slot: {
    position: "absolute", top: 13, width: 44, height: 44,
    alignItems: "center", justifyContent: "center",
  },
  slotChats: { left: 14 },
  slotThoughts: { left: "25%" },
  slotSearch: { right: "25%" },
  slotPhone: { right: 14 },
  // The badge: a small violet dot at the stream button's upper
  // edge while unviewed thoughts wait. Real state from the
  // store — it exists only when the count does.
  badgeDot: {
    position: "absolute", top: 5, right: 5, width: 9, height: 9, borderRadius: 4.5,
    backgroundColor: PURPLE, borderWidth: 1.5, borderColor: "#1F232C",
  },
  // Her live light on the circle: a 14pt dot centered on the
  // ring at its lower-right (the ring's heart is at 55,55 with
  // radius 55, so the lower edge at 45° sits at 94,94; the dot's
  // corner goes at 87,87). Its dark border is the field it rides
  // over, so the dot reads as set into the ring.
  statusDot: {
    position: "absolute", left: 87, top: 87, width: 14, height: 14, borderRadius: 7,
    borderWidth: 2.5, borderColor: "#101216",
  },
  statusDotLit: { backgroundColor: PURPLE, boxShadow: "0 0 10px rgba(139,92,246,0.8)" },
  statusDotDim: { backgroundColor: "rgba(139,92,246,0.30)" },
  // The chats button announces itself as a button: a quiet ring
  // around the list glyph, where her picture's gear sat bare.
  chatsRing: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)",
  },
  circleWrap: {
    position: "absolute", top: 15, left: "50%", marginLeft: -55,
    width: 110, height: 110, zIndex: 2,
  },
  circle: {
    width: 110, height: 110, borderRadius: 55, overflow: "hidden",
    borderWidth: 4, borderColor: "#FFFFFF", backgroundColor: "#1B1D23",
    boxShadow: "0 12px 26px rgba(0,0,0,0.5)",
  },
  storageNote: { color: ink.muted, fontSize: 12, fontWeight: "600", textAlign: "center", paddingVertical: 4, paddingHorizontal: 16 },
  previewWrap: { paddingHorizontal: 12, marginBottom: 8 },
  cameraPreview: { width: "100%", height: 200, borderRadius: radius.sm, overflow: "hidden" },
  previewNote: { color: ink.muted, fontSize: 10.5, lineHeight: 14, textAlign: "center", paddingTop: 4 },
  window: { flex: 1 },
  windowContent: { flexGrow: 1, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 8 },
  welcome: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 16 },
  welcomeText: { color: ink.body, fontWeight: "500", fontSize: 16, textAlign: "center" },
  // Her bubbles: moderately rounded rectangles, tighter than
  // pills, hugging their text — hers right in filled purple,
  // Lucy's left in dark near-black. The timestamp rides inside,
  // at the lower right, softened from the bubble's own text.
  bubble: { maxWidth: "80%", borderRadius: 14, paddingHorizontal: 13, paddingTop: 9, paddingBottom: 8, marginVertical: 4 },
  bubbleOwner: { alignSelf: "flex-end", backgroundColor: PURPLE_DEEP },
  bubbleLucy: {
    alignSelf: "flex-start", backgroundColor: "#161A22",
    borderWidth: 1, borderColor: "rgba(240,244,250,0.08)",
  },
  // Search's landing light (v34): while a bubble is the matched
  // one, it wears a violet edge and a soft halo — real state
  // with a timer, gone when its moment passes.
  bubbleHighlight: {
    borderWidth: 1.5, borderColor: PURPLE_SOFT,
    boxShadow: "0 0 18px rgba(139,92,246,0.55)",
  },
  bubbleInner: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end" },
  messageText: { flexShrink: 1, fontSize: 16.5, lineHeight: 22 },
  messageTextOwner: { color: "#FFFFFF" },
  messageTextLucy: { color: "#E8EAEE" },
  // The timestamp rides at the lower right: an auto left margin
  // (zero while the line is being measured, so the bubble still
  // hugs its text) pushes it to the end of whichever line it
  // lands on — beside a short text, or alone under a long one.
  messageTime: { fontSize: 11, lineHeight: 14, marginLeft: "auto", paddingLeft: 8, marginBottom: 1 },
  messageTimeOwner: { color: "rgba(255,255,255,0.72)" },
  messageTimeLucy: { color: "rgba(232,234,238,0.55)" },
  // The call strip: the old rail's live-call stack, riding above
  // the composer while a call is up.
  callStrip: {
    flexDirection: "row", flexWrap: "wrap", gap: 6,
    paddingHorizontal: 12, paddingTop: 8,
  },
  chip: {
    minHeight: 38, justifyContent: "center", paddingHorizontal: 11, borderRadius: radius.sm,
    overflow: "hidden", borderWidth: 1, borderColor: glass.edge,
  },
  chipSelected: { borderColor: glass.edgeBright, backgroundColor: "rgba(255,255,255,0.10)" },
  chipLabel: { color: ink.primary, fontSize: 12.5, textAlign: "center", fontWeight: "600" },
  chipLabelSelected: { color: ink.accent },
  // The composer: her pill, plus the round purple button outside
  // it at its right, softly glowing.
  composerRow: {
    flexDirection: "row", alignItems: "flex-end", gap: 10,
    paddingHorizontal: 12, paddingTop: 8,
  },
  pill: {
    flex: 1, minHeight: 56, borderRadius: 999, overflow: "hidden",
    borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
    justifyContent: "center",
  },
  pillInner: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 14, paddingVertical: 7 },
  pillCamera: { width: 36, height: 36, alignItems: "center", justifyContent: "center", marginRight: -6 },
  input: {
    flex: 1, color: ink.primary, fontFamily: BODY_FONT, fontSize: 16.5,
    minHeight: 40, maxHeight: 110, paddingVertical: 8,
  },
  roundButton: {
    width: 54, height: 54, borderRadius: 27, backgroundColor: PURPLE_DEEP,
    alignItems: "center", justifyContent: "center",
    boxShadow: "0 0 20px rgba(139,92,246,0.55)",
  },
  pressed: { opacity: 0.72 },
});

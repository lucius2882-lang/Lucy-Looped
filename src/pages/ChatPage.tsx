import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Alert, Animated, Easing, Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View,
} from "react-native";
import { CameraView, type CameraType } from "expo-camera";
import { SurfaceText as Text } from "../components/SurfaceText";
import { LucyBubble } from "../components/LucyBubble";
import { HistoryDrawer } from "../components/HistoryDrawer";
import { GlassFill, GlassPanel } from "../components/Glass";
import { Icon } from "../components/primitives";
import type { useConversations } from "../data/conversations";
import { useCameraGate, useMicrophone } from "../hooks/useSenses";
import { BODY_FONT, glass, ink, radius } from "../theme";
import type { LucyMood } from "../types";

const RAIL_ICONS: Record<string, string> = {
  history: "M4 6H18M4 11H14M4 16H18",
  new: "M5 10H15M10 5V15",
  read: "M4 9v6h4l5 4V5L8 9H4zM15.5 8.5a5 5 0 0 1 0 7",
  call: "M4 2.5h3l1.6 4.6L6.2 8.6a12.5 12.5 0 0 0 5.2 5.2l1.5-2.4 4.6 1.6v3a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 2 4.6a2 2 0 0 1 2-2.1z",
  tools: "M3 5 H17 M3 10 H17 M3 15 H17 M7 3 V7 M13 8 V12 M8 13 V17",
};

function RailButton({ label, icon, selected = false, disabled = false, onPress }: {
  label: string;
  icon: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.railButton, selected && styles.railButtonSelected, (disabled || pressed) && styles.pressed]}
    >
      <Icon d={RAIL_ICONS[icon]} size={23} color={selected ? ink.accent : "#E9E9EB"} width={1.5} />
      <Text subhead style={[styles.railLabel, selected && styles.railLabelSelected]}>{label}</Text>
    </Pressable>
  );
}

function RailAction({ label, selected = false, disabled = false, onPress }: {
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
      style={({ pressed }) => [styles.railAction, selected && styles.railActionSelected, (disabled || pressed) && styles.pressed]}
    >
      <Text style={styles.railActionLabel}>{label}</Text>
    </Pressable>
  );
}

type Chat = ReturnType<typeof useConversations>;

/**
 * Chat. A slim header rides above this page in the shell (Lucy
 * alone, centered — tapping her starts a call). The page itself is a
 * row: every tool lives down the LEFT RAIL, and the conversation owns
 * the rest of the space.
 *
 * The rail is glass, sized to its contents — no empty column under
 * the tools — and it folds away entirely on her tap, leaving a slim
 * glass edge handle; the conversation takes the full width while it
 * is folded. When a call is live the rail grows the full call stack.
 * The welcome bubble in the empty conversation is the page's second
 * sanctioned Lucy, and tapping it starts a call like every Lucy.
 *
 * THE KEYBOARD LAW (v25, her word: "When you go to write the
 * keyboard covers the text being typed"): the composer NEVER sits
 * under the keyboard. The page listens for the keyboard's own
 * reported height and gives the screen exactly that much bottom
 * padding while it is up, so the composer and the words being typed
 * ride above the keyboard's top edge and the message list shrinks
 * and scrolls in the space that remains. When the keyboard closes,
 * the padding returns to the dock clearance. (The first build of
 * this page had no keyboard handling at all — on her phone the
 * composer simply vanished behind the keys.)
 */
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
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(true);
  const railAnim = useRef(new Animated.Value(1)).current;
  const [facing, setFacing] = useState<CameraType | null>(null);
  const [muted, setMuted] = useState(false);
  const [silenced, setSilenced] = useState(false);
  const cameraGate = useCameraGate();
  const microphone = useMicrophone();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { speaking, reducedMotion } = mood;

  useEffect(() => {
    Animated.timing(railAnim, {
      toValue: railOpen ? 1 : 0,
      duration: reducedMotion ? 0 : 280,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [railOpen, reducedMotion, railAnim]);
  const railWidth = railAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 92] });
  const handleOpacity = railAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  useEffect(() => {
    if (messages.length === 0) return;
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
    if (id) chat.select(id);
    else chat.start();
  };

  const toggleFacing = (next: CameraType) => {
    if (facing === next) {
      setFacing(null);
      return;
    }
    void cameraGate.ensure(() => setFacing(next));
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

  return (
    <View style={[styles.screen, keyboardHeight > 0 && { paddingBottom: keyboardHeight }]}>
      <Animated.View style={[styles.railWrap, { width: railWidth }]}>
        <Animated.View pointerEvents={railOpen ? "auto" : "none"} style={{ opacity: railAnim }}>
          <GlassPanel radius={radius.lg} intensity={48} style={styles.rail} contentStyle={styles.railContent}>
          <RailButton label="History" icon="history" onPress={() => { Keyboard.dismiss(); setHistoryOpen(true); }} />
          <RailButton label="New" icon="new" onPress={() => changeConversation()} />
          <RailButton
            label={speaking ? "Stop" : "Read"}
            icon="read"
            selected={speaking}
            disabled={messages.length === 0 || silenced}
            onPress={speaking ? stopSpeech : () => lastMessage && speak(lastMessage.text)}
          />
          <RailButton label="Call" icon="call" selected={callActive} onPress={callActive ? onEndCall : onStartCall} />
          {callActive && (
            <View style={styles.callStack}>
              <RailAction label="Front" disabled={halted || cameraGate.pending} selected={facing === "front"} onPress={() => toggleFacing("front")} />
              <RailAction label="Back" disabled={halted || cameraGate.pending} selected={facing === "back"} onPress={() => toggleFacing("back")} />
              <RailAction label="Share" disabled />
              <RailAction label={muted ? "Unmute" : "Mute"} selected={muted} onPress={toggleMute} />
              <RailAction label={microphone.mic ? "Stop rec" : "Record"} selected={microphone.mic} disabled={halted || microphone.pending || muted} onPress={toggleRecord} />
              <RailAction label="Silence" selected={silenced} onPress={toggleSilence} />
              <RailAction label="End call" disabled={cameraGate.pending} onPress={onEndCall} />
              <Text style={styles.railNote}>Camera stays on this device.</Text>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fold chat tools away"
            onPress={() => setRailOpen(false)}
            style={({ pressed }) => [styles.fold, pressed && styles.pressed]}
          >
            <Text style={styles.foldText}>‹ Fold</Text>
          </Pressable>
          </GlassPanel>
        </Animated.View>
        <Animated.View pointerEvents={railOpen ? "none" : "auto"} style={[styles.handleWrap, { opacity: handleOpacity }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show chat tools"
            onPress={() => setRailOpen(true)}
            style={({ pressed }) => [styles.handle, pressed && styles.pressed]}
          >
            <GlassFill intensity={44} radius={radius.sm} />
            <Icon d={RAIL_ICONS.tools} size={17} color="#E9E9EB" width={1.5} />
            <Text style={styles.handleChevron}>›</Text>
          </Pressable>
        </Animated.View>
      </Animated.View>

      <View style={styles.main}>
        <View style={styles.titleBar}>
          <Text accessibilityRole="header" style={styles.title}>{chat.active?.title ?? "Chat"}</Text>
          <Text numberOfLines={1} style={styles.status}>
            {chat.storageFailed ? "System · History could not be saved on this device" : "On this device"}
          </Text>
        </View>
        {callActive && facing && (
          <CameraView
            key={facing}
            style={styles.cameraPreview}
            facing={facing}
            onMountError={({ message }) => { setFacing(null); Alert.alert("Camera unavailable", message); }}
          />
        )}
        <ScrollView
          ref={scroll}
          style={styles.window}
          contentContainerStyle={styles.windowContent}
          onContentSizeChange={() => { if (messages.length > 0 && !speaking) scroll.current?.scrollToEnd({ animated: false }); }}
          keyboardShouldPersistTaps="handled"
        >
          {messages.length === 0 && !callActive && (
            <View style={styles.welcome}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Call Lucy"
                onPress={onStartCall}
                style={({ pressed }) => [styles.welcomeBubble, pressed && styles.pressed]}
              >
                <LucyBubble pulse={pulse} {...mood} />
              </Pressable>
              <Text accessibilityRole="header" style={styles.welcomeTitle}>Start a conversation</Text>
            </View>
          )}
          {messages.map(message => (
            <View key={message.id} style={styles.messageWrap}>
              <Text style={styles.messageTime}>{message.time}</Text>
              <View style={styles.messageBubble}>
                <GlassFill intensity={22} tint={glass.tintSoft} radius={radius.md} />
                <Text style={styles.messageText}>{message.text}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
        <GlassPanel radius={radius.lg} intensity={54} contentStyle={styles.composerContent}>
          <TextInput
            accessibilityLabel="Write a local preview message"
            value={draft}
            onChangeText={setDraft}
            maxLength={4000}
            placeholder="Write a message…"
            placeholderTextColor={ink.muted}
            style={styles.input}
            multiline
            textAlignVertical="top"
            keyboardAppearance="dark"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add local message"
            accessibilityState={{ disabled: !chat.ready || !draft.trim() }}
            disabled={!chat.ready || !draft.trim()}
            onPress={chat.send}
            style={({ pressed }) => [styles.send, (!chat.ready || !draft.trim()) && styles.sendDisabled, pressed && styles.pressed]}
          >
            <Text style={styles.sendGlyph}>↑</Text>
          </Pressable>
        </GlassPanel>
      </View>

      {historyOpen && (
        <HistoryDrawer
          threads={chat.threads}
          activeId={chat.active?.id}
          reducedMotion={reducedMotion}
          onClose={() => setHistoryOpen(false)}
          onCreate={() => changeConversation()}
          onSelect={changeConversation}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The Chat screen is not a scrolling page, so its dock clearance is
  // carried here instead: the composer and the rail both finish
  // above the floating dock, never beneath it.
  screen: {
    flex: 1, width: "100%", maxWidth: 680, alignSelf: "center",
    flexDirection: "row", gap: 10, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 92,
  },
  railWrap: { overflow: "hidden", alignSelf: "stretch", maxHeight: "100%" },
  rail: { width: 92, alignSelf: "flex-start" },
  railContent: { alignItems: "stretch", gap: 6, paddingVertical: 10, paddingHorizontal: 7 },
  railButton: { alignItems: "center", justifyContent: "center", gap: 4, minHeight: 62, paddingVertical: 7, borderRadius: radius.sm },
  railButtonSelected: { backgroundColor: "rgba(255,255,255,0.09)" },
  railLabel: { color: ink.body, fontSize: 12, lineHeight: 15, fontWeight: "600", textAlign: "center" },
  railLabelSelected: { color: ink.accent },
  callStack: {
    gap: 5, marginTop: 4, paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: glass.edge,
  },
  railAction: {
    minHeight: 40, justifyContent: "center", paddingHorizontal: 4, borderRadius: radius.sm,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge,
  },
  railActionSelected: { backgroundColor: "rgba(255,255,255,0.12)" },
  railActionLabel: { color: ink.primary, fontSize: 12.5, textAlign: "center", fontWeight: "600" },
  railNote: { color: ink.muted, fontSize: 10.5, lineHeight: 14, textAlign: "center", paddingTop: 3 },
  fold: {
    alignItems: "center", justifyContent: "center", minHeight: 38, marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: glass.edge,
  },
  foldText: { color: ink.body, fontSize: 12.5, fontWeight: "600" },
  handleWrap: { position: "absolute", left: 0, top: 0 },
  handle: {
    width: 28, minHeight: 118, alignItems: "center", justifyContent: "center", gap: 7,
    paddingVertical: 12, borderRadius: radius.sm, overflow: "hidden",
    borderWidth: 1, borderColor: glass.edgeBright, boxShadow: glass.shadowSoft,
  },
  handleChevron: { color: ink.accent, fontSize: 19, lineHeight: 20, fontWeight: "700" },
  main: { flex: 1, minWidth: 0 },
  titleBar: { paddingHorizontal: 4, paddingBottom: 8 },
  title: { color: ink.display, fontWeight: "700", fontSize: 21, letterSpacing: -0.26 },
  status: { color: ink.muted, fontSize: 12, fontWeight: "600" },
  cameraPreview: { width: "100%", height: 200, borderRadius: radius.sm, overflow: "hidden", marginBottom: 8 },
  window: { flex: 1, marginBottom: 10 },
  windowContent: { flexGrow: 1, paddingBottom: 4 },
  welcome: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 16 },
  // The welcome Lucy is container-sized: a wide share of the
  // conversation column, and she fills the square herself.
  welcomeBubble: { width: "68%", aspectRatio: 1, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  welcomeTitle: { color: ink.body, fontWeight: "500", fontSize: 17, textAlign: "center" },
  messageWrap: { alignItems: "flex-end", paddingHorizontal: 4, marginVertical: 5 },
  messageTime: { color: ink.muted, fontSize: 14, marginBottom: 4, marginRight: 3 },
  messageBubble: {
    maxWidth: "88%", overflow: "hidden", borderWidth: 1, borderColor: glass.edge,
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.md,
  },
  messageText: { color: ink.primary, fontSize: 19, lineHeight: 25 },
  composerContent: { flexDirection: "row", alignItems: "flex-end", gap: 4, padding: 5 },
  input: { flex: 1, color: ink.primary, fontFamily: BODY_FONT, fontSize: 19, minHeight: 44, maxHeight: 110, paddingHorizontal: 9, paddingTop: 11, paddingBottom: 8 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: ink.accent, alignItems: "center", justifyContent: "center", marginLeft: 5 },
  sendDisabled: { opacity: 0.42 },
  sendGlyph: { color: "#27212B", fontSize: 23, fontWeight: "700" },
  pressed: { opacity: 0.72 },
});

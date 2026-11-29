import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo, Alert, Animated, AppState, Easing, Keyboard, ScrollView, View, Pressable, TextInput,
  StyleSheet, Switch, Platform, KeyboardAvoidingView, useWindowDimensions,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions, type CameraType } from "expo-camera";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { StatusBar } from "expo-status-bar";
import * as Speech from "expo-speech";
import { useFonts } from "expo-font";
import { PlayfairDisplay_500Medium, PlayfairDisplay_700Bold, PlayfairDisplay_800ExtraBold, PlayfairDisplay_900Black } from "@expo-google-fonts/playfair-display";
import { ConversationDrawer } from "./src/components/ConversationDrawer";
import { useConversations } from "./src/data/conversations";
import { SurfaceText as Text } from "./src/components/SurfaceText";
import { MirrorSurface } from "./src/components/MirrorSurface";
import { DISPLAY_FONT, DISPLAY_FONT_BLACK, DISPLAY_FONT_BOLD, DISPLAY_FONT_MEDIUM, FontReadyContext, glass, ink, mirror } from "./src/theme";
import { LucyBubble } from "./src/components/LucyBubble";
import { EcosystemMap } from "./src/components/EcosystemMap";
import { allConcepts, findConcept, findConceptTrail, REGIONS } from "./src/data/ecosystem";

type Tab = "Ecosystem" | "Chat" | "Presence" | "Controls";
type Room = { id: string; name: string; verbs: string; description: string };


const TAB_ICONS: Record<Tab, string> = {
  Ecosystem: "M10 2 L12 8 L18 10 L12 12 L10 18 L8 12 L2 10 L8 8 Z",
  Chat: "M4 4 H16 A2 2 0 0 1 18 6 V12 A2 2 0 0 1 16 14 H9 L5 17 V14 H4 A2 2 0 0 1 2 12 V6 A2 2 0 0 1 4 4 Z M6 9 H14",
  Presence: "M2 10 C6 3 14 3 18 10 C14 17 6 17 2 10 Z M10 7 A3 3 0 1 0 10 13 A3 3 0 1 0 10 7 Z",
  Controls: "M3 5 H17 M3 10 H17 M3 15 H17 M7 3 V7 M13 8 V12 M8 13 V17",
};
const ROOM_ICONS: Record<string, string> = {
  library: "M10 5 C7.5 3.5 5 3.5 2.5 4.5 V15 C5 14 7.5 14 10 15.5 C12.5 14 15 14 17.5 15 V4.5 C15 3.5 12.5 3.5 10 5 Z M10 5 V15.5",
  gym: "M3.5 8 V12 M6 6 V14 M6 10 H14 M14 6 V14 M16.5 8 V12",
  theater: "M3 4 H17 V16 H3 Z M8 7 L13 10 L8 13 Z",
  workshop: "M3 15 L12 6 M10 4 L14 2 L17 5 L15 9 L12 6 M3 15 L5 17 L9 13",
  swarm: "M10 3 L4 8 L6 15 L14 15 L16 8 Z M10 3 V10 M4 8 L10 10 L16 8 M6 15 L10 10 L14 15",
  guardhouse: "M10 2 L17 5 V10 C17 14 13 17 10 18 C7 17 3 14 3 10 V5 Z M7 10 L9 12 L13 8",
};
const REGION_NAMES: Record<string, string> = {
  mind: "Mind", world: "World", creation: "Creation", identity: "Identity", knowledge: "Knowledge",
};

const ROOMS: Room[] = [
  { id: "library", name: "Library", verbs: "Collect · connect · retrieve", description: "A quiet architecture for references, ideas, source material, and the threads that join them." },
  { id: "gym", name: "Gym", verbs: "Train · practice · refine", description: "A place for deliberate practice, repetition, skill-building, and measuring progress." },
  { id: "theater", name: "Theater", verbs: "Imagine · experience · play", description: "A space for simulation, storytelling, immersive experiences, and trying possibilities safely." },
  { id: "workshop", name: "Workshop", verbs: "Build · test · iterate", description: "A practical environment for making things, prototyping, debugging, and improving artifacts." },
  { id: "swarm", name: "Swarm", verbs: "Coordinate · distribute · observe", description: "A future coordination surface for independent agents and collaborative processes. Not connected in this shell." },
  { id: "guardhouse", name: "Guardhouse", verbs: "Protect · verify · govern", description: "A future oversight surface for permissions, boundaries, auditing, and deliberate authorization." },
];

function SectionLabel({ children }: { children: string }) {
  return <Text serif style={styles.sectionEyebrow}>{children.toUpperCase()}</Text>;
}

function ActionPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <Text serif style={styles.pillText}>{label}</Text>
    </Pressable>
  );
}

function TabButton({ label, selected, onPress }: { label: Tab; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
    >
      {selected && <View style={styles.tabIndicator} />}
      <Svg accessible={false} width={19} height={19} viewBox="0 0 20 20">
        <Path d={TAB_ICONS[label]} fill="none" stroke={selected ? colors.accent : colors.muted} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Text serif style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function CallAction({ label, selected = false, disabled = false, compact = false, onPress }: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.callAction, compact && styles.callButton, selected && styles.callActionSelected, (disabled || pressed) && styles.pressed]}
    >
      <Text serif style={[styles.callActionLabel, compact && styles.callButtonLabel]}>{label}</Text>
    </Pressable>
  );
}

const RAIL_ICONS: Record<string, string> = {
  history: "M4 6H18M4 11H14M4 16H18",
  new: "M5 10H15M10 5V15",
  read: "M4 9v6h4l5 4V5L8 9H4zM15.5 8.5a5 5 0 0 1 0 7",
  call: "M4 2.5h3l1.6 4.6L6.2 8.6a12.5 12.5 0 0 0 5.2 5.2l1.5-2.4 4.6 1.6v3a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 2 4.6a2 2 0 0 1 2-2.1z",
};

/** A tool in the Chat page's left-hand rail: icon over a recessed
 *  Playfair label, in the same glass as every other control. */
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
      <Svg accessible={false} width={23} height={23} viewBox="0 0 20 20">
        <Path d={RAIL_ICONS[icon]} fill="none" stroke={selected ? colors.accent : "#E9E9EB"} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Text serif style={[styles.railLabel, selected && styles.railLabelSelected]}>{label}</Text>
    </Pressable>
  );
}

/** A call control stacked inside the rail while a call preview is open. */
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
      <Text serif style={styles.railActionLabel}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <LucyInterface />
    </SafeAreaProvider>
  );
}

function useVisibleHeight() {
  const [height, setHeight] = useState<number>();
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined" || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const resize = () => setHeight(viewport.scale === 1 ? Math.round(viewport.height) : undefined);
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);
  return height;
}

function LucyInterface() {
  const [fontsLoaded, fontError] = useFonts({
    [DISPLAY_FONT_MEDIUM]: PlayfairDisplay_500Medium,
    [DISPLAY_FONT]: PlayfairDisplay_700Bold,
    [DISPLAY_FONT_BOLD]: PlayfairDisplay_800ExtraBold,
    [DISPLAY_FONT_BLACK]: PlayfairDisplay_900Black,
  });
  const visibleHeight = useVisibleHeight();
  const { height: windowHeight } = useWindowDimensions();
  const viewportHeight = visibleHeight ?? windowHeight;
  // The header is a slim proportion of the viewport, and Lucy sizes
  // herself to the space it gives her — no fixed point cap anywhere.
  // Half its former height: pages get their room back while she still
  // scales to her space. Ecosystem has no header at all (fix 8): that
  // page opens straight on its own masthead.
  const headerHeight = Math.round(viewportHeight * .09);
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [regionId, setRegionId] = useState("mind");
  const [atlasFocused, setAtlasFocused] = useState(false);
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [atlasSeed] = useState(() => Math.random());
  const [historyOpen, setHistoryOpen] = useState(false);
  const chat = useConversations();
  const { messages, draft: chatDraft, setDraft: setChatDraft } = chat;
  const [speaking, setSpeaking] = useState(false);
  const [wordBoundary, setWordBoundary] = useState(0);
  const speechRun = useRef(0);
  const chatScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const screenScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const microphoneRequest = useRef(false);
  const microphoneActive = useRef(false);
  const appActive = useRef(true);
  const [mic, setMic] = useState(false);
  const [micPending, setMicPending] = useState(false);
  const [camera, setCamera] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [cameraPending, setCameraPending] = useState(false);
  const [screen, setScreen] = useState(false);
  const [silent, setSilent] = useState(true);
  const [presenceActive, setPresenceActive] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [callFacing, setCallFacing] = useState<CameraType | null>(null);
  const [callMuted, setCallMuted] = useState(false);
  const [callRecording, setCallRecording] = useState(false);
  const [callSilenced, setCallSilenced] = useState(false);
  const [expandedRoom, setExpandedRoom] = useState<string | null>(null);
  // The Chat rail folds away (fix 7): the conversation takes the full
  // width, and a slim glass handle at the edge brings the tools back.
  const [railOpen, setRailOpen] = useState(true);
  const railAnim = useRef(new Animated.Value(1)).current;
  const [depth, setDepth] = useState(1);
  const pulse = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    Animated.timing(railAnim, {
      toValue: railOpen ? 1 : 0,
      duration: reduceMotion ? 0 : 280,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [railOpen, reduceMotion, railAnim]);
  const railWidth = railAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 92] });
  const railHandleOpacity = railAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  useEffect(() => {
    let subscribed = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (subscribed) setReduceMotion(value);
    });
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      subscribed = false;
      listener.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const motion = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 2500, useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 0, duration: 2500, useNativeDriver: true, isInteraction: false }),
    ]));
    motion.start();
    return () => {
      motion.stop();
      pulse.setValue(0);
    };
  }, [pulse, reduceMotion]);

  useEffect(() => {
    const appStateSubscription = AppState.addEventListener("change", state => {
      appActive.current = state !== "background";
      if (state === "background") {
        microphoneRequest.current = false;
        if (microphoneActive.current) {
          microphoneActive.current = false;
          void recorder.stop().catch(() => { /* The recorder may already be stopped. */ });
          setMic(false);
        }
        setCamera(false);
        setCallFacing(null);
      }
    });
    return () => {
      appStateSubscription.remove();
    };
  }, [recorder]);

  useEffect(() => {
    if (tab !== "Chat" || messages.length === 0) return;
    const frame = requestAnimationFrame(() => chatScroll.current?.scrollToEnd({ animated: false }));
    return () => cancelAnimationFrame(frame);
  }, [tab, messages]);

  const region = REGIONS.find(item => item.id === regionId) ?? REGIONS[0];
  const selectedConcept = conceptId ? findConcept(region, conceptId) ?? null : null;
  const selectedTrail = conceptId ? findConceptTrail(region, conceptId) ?? [] : [];
  const branches = selectedConcept?.children ?? region.concepts;
  const concepts = useMemo(() => allConcepts(), []);
  const matchingConcepts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return [];
    return concepts
      .map(item => {
        const label = item.label.toLocaleLowerCase();
        const description = item.description.toLocaleLowerCase();
        const score = label === query ? 0 : label.startsWith(query) ? 1 : label.includes(query) ? 2 : description.includes(query) ? 3 : -1;
        return { item, score };
      })
      .filter(result => result.score >= 0)
      .sort((left, right) => left.score - right.score || left.item.label.localeCompare(right.item.label))
      .map(result => result.item);
  }, [concepts, search]);
  const results = matchingConcepts.slice(0, 8);

  const toggleMicrophone = async (enabled: boolean) => {
    setMicPending(true);
    microphoneRequest.current = enabled;
    try {
      if (!enabled) {
        await recorder.stop();
        microphoneActive.current = false;
        setMic(false);
        return;
      }

      const permission = await requestRecordingPermissionsAsync();
      if (!microphoneRequest.current) return;
      if (!permission.granted) {
        Alert.alert("Microphone access is off", "Allow microphone access in your device settings to record locally.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (!microphoneRequest.current) return;
      await recorder.prepareToRecordAsync();
      if (!microphoneRequest.current) {
        await recorder.stop();
        return;
      }
      recorder.record();
      microphoneActive.current = true;
      setMic(true);
    } catch (error) {
      if (appActive.current) {
        Alert.alert("Microphone unavailable", error instanceof Error ? error.message : "The microphone could not be changed.");
      }
    } finally {
      microphoneRequest.current = false;
      setMicPending(false);
    }
  };

  const enableCamera = async (onGranted: () => void) => {
    setCameraPending(true);
    try {
      const permission = cameraPermission?.granted ? cameraPermission : await requestCameraPermission();
      if (!appActive.current) return;
      if (permission.granted) {
        onGranted();
      } else {
        Alert.alert("Camera access is off", "Allow camera access in your device settings to show a local preview.");
      }
    } catch (error) {
      Alert.alert("Camera unavailable", error instanceof Error ? error.message : "The camera could not be started.");
    } finally {
      setCameraPending(false);
    }
  };

  const openCall = () => {
    setTab("Chat");
    setCallActive(true);
  };

  const closeCall = () => {
    setCallActive(false);
    setCallFacing(null);
  };

  const chooseRegion = (id: string) => {
    setAtlasFocused(true);
    setRegionId(id);
    setConceptId(null);
  };

  const chooseConcept = (id: string, nextRegionId = regionId) => {
    setAtlasFocused(true);
    if (nextRegionId !== regionId) setRegionId(nextRegionId);
    setConceptId(id);
    setSearch("");
  };

  const goUp = () => {
    setConceptId(selectedTrail[selectedTrail.length - 2]?.id ?? null);
  };

  const stopSpeech = () => {
    speechRun.current += 1;
    setSpeaking(false);
    void Speech.stop().catch(() => {});
  };

  const speakMessage = (message: string) => {
    const run = ++speechRun.current;
    setSpeaking(true);
    setWordBoundary(0);
    const finish = () => { if (speechRun.current === run) setSpeaking(false); };
    void Speech.stop().then(() => {
      if (run !== speechRun.current) return;
      Speech.speak(message, {
        rate: 0.91,
        onBoundary: () => { if (run === speechRun.current) setWordBoundary(value => value + 1); },
        onDone: finish,
        onStopped: finish,
        onError: finish,
      });
    }).catch(finish);
  };

  const switchTab = (next: Tab) => {
    if (tab === "Chat" && next !== "Chat") stopSpeech();
    setTab(next);
  };

  const openHistory = () => {
    Keyboard.dismiss();
    setHistoryOpen(true);
  };

  const changeConversation = (id?: string) => {
    setHistoryOpen(false);
    stopSpeech();
    closeCall();
    if (id) chat.select(id);
    else chat.start();
  };

  return (
    <FontReadyContext.Provider value={fontsLoaded || !!fontError}>
    <SafeAreaView style={[styles.safe, visibleHeight === undefined ? styles.flex : { height: visibleHeight, flexShrink: 0 }]}>
      <StatusBar style="light" />
      <MirrorSurface reducedMotion={reduceMotion} />
      {tab !== "Ecosystem" && (
      <View style={[styles.header, { minHeight: headerHeight }]}>
        <Text style={styles.brand}>LUCY</Text>

        <Pressable accessibilityRole="button" accessibilityLabel={callActive && tab === "Chat" ? "Close Lucy call preview" : "Call Lucy"}
          accessibilityState={{ expanded: callActive && tab === "Chat" }} testID="pinned-lucy"
          onPress={callActive && tab === "Chat" ? closeCall : openCall}
          style={({ pressed }) => [styles.bubbleButton, pressed && styles.pressed]}>
          <LucyBubble pulse={pulse} speaking={speaking} boundary={wordBoundary} reducedMotion={reduceMotion} />
        </Pressable>
      </View>
      )}

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {tab === "Chat" ? (
          <View style={styles.chatScreen}>
            {/* Every Chat tool lives down the left-hand side: history,
                new chat, read aloud, and the call controls when a call
                preview is open. The rail is sized to its tools — no
                empty column under them — and it folds away entirely:
                the conversation takes the full width, and a slim glass
                handle at the edge brings the tools back on her tap. */}
            <Animated.View style={[styles.chatRailWrap, { width: railWidth }]}>
              <Animated.View pointerEvents={railOpen ? "auto" : "none"}
                style={[styles.chatRail, { opacity: railAnim }]}>
                <RailButton label="History" icon="history" onPress={openHistory} />
                <RailButton label="New" icon="new" onPress={() => changeConversation()} />
                <RailButton label={speaking ? "Stop" : "Read"} icon="read" selected={speaking}
                  disabled={messages.length === 0}
                  onPress={speaking ? stopSpeech : () => speakMessage(messages[messages.length - 1].text)} />
                <RailButton label="Call" icon="call" selected={callActive}
                  onPress={callActive ? closeCall : openCall} />
                {callActive && (
                  <View style={styles.railCallStack}>
                    <RailAction label="Front" disabled={cameraPending} selected={callFacing === "front"}
                      onPress={() => callFacing === "front" ? setCallFacing(null) : void enableCamera(() => setCallFacing("front"))} />
                    <RailAction label="Back" disabled={cameraPending} selected={callFacing === "back"}
                      onPress={() => callFacing === "back" ? setCallFacing(null) : void enableCamera(() => setCallFacing("back"))} />
                    <RailAction label="Share" disabled />
                    <RailAction label={callMuted ? "Unmute" : "Mute"} selected={callMuted} onPress={() => setCallMuted(value => !value)} />
                    <RailAction label={callRecording ? "Stop rec" : "Record"} selected={callRecording}
                      onPress={() => setCallRecording(value => !value)} />
                    <RailAction label="Silence" selected={callSilenced} onPress={() => setCallSilenced(value => !value)} />
                    <RailAction label="End call" disabled={cameraPending} onPress={closeCall} />
                    <Text style={styles.railNote}>Camera stays on this device.</Text>
                  </View>
                )}
                <Pressable accessibilityRole="button" accessibilityLabel="Fold chat tools away"
                  onPress={() => setRailOpen(false)}
                  style={({ pressed }) => [styles.railFold, pressed && styles.pressed]}>
                  <Text serif style={styles.railFoldText}>‹ Fold</Text>
                </Pressable>
              </Animated.View>
              <Animated.View pointerEvents={railOpen ? "none" : "auto"}
                style={[styles.chatRailHandleWrap, { opacity: railHandleOpacity }]}>
                <Pressable accessibilityRole="button" accessibilityLabel="Show chat tools"
                  onPress={() => setRailOpen(true)}
                  style={({ pressed }) => [styles.chatRailHandle, pressed && styles.pressed]}>
                  <Svg accessible={false} width={17} height={17} viewBox="0 0 20 20">
                    <Path d={RAIL_ICONS.history} fill="none" stroke="#E9E9EB" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                  <Text style={styles.chatRailHandleChevron}>›</Text>
                </Pressable>
              </Animated.View>
            </Animated.View>
            <View style={styles.chatMain}>
              <View style={styles.chatTitleBar}>
                <Text accessibilityRole="header" numberOfLines={1} style={styles.chatTitle}>{chat.active?.title ?? "Chat"}</Text>
                <Text numberOfLines={1} style={styles.statusText}>{chat.storageFailed ? "History could not be saved" : "On this device"}</Text>
              </View>
              {callFacing && <CameraView key={callFacing} style={styles.cameraPreview} facing={callFacing}
                onMountError={({ message }) => { setCallFacing(null); Alert.alert("Camera unavailable", message); }} />}
              <ScrollView
                ref={chatScroll}
                style={styles.chatWindow}
                contentContainerStyle={styles.chatContent}
                onContentSizeChange={() => { if (messages.length > 0 && !speaking) chatScroll.current?.scrollToEnd({ animated: false }); }}
                keyboardShouldPersistTaps="handled"
              >
                {messages.length === 0 && !callActive && (
                  <View style={styles.chatWelcome}>
                    <View style={styles.welcomeLucy}>
                      <LucyBubble pulse={pulse} speaking={speaking} boundary={wordBoundary} reducedMotion={reduceMotion} />
                    </View>
                    <Text accessibilityRole="header" style={styles.welcomeTitle}>Start a conversation</Text>
                  </View>
                )}
                {messages.map(message => (
                  <View key={message.id} style={styles.messageWrap}>
                    <Text style={styles.messageTime}>{message.time}</Text>
                    <View style={styles.messageBubble}><Text style={styles.messageText}>{message.text}</Text></View>
                  </View>
                ))}
              </ScrollView>
              <View style={styles.chatComposer}>
                <TextInput accessibilityLabel="Write a local preview message" value={chatDraft} onChangeText={setChatDraft}
                  maxLength={4000} placeholder="Write a message…" placeholderTextColor={colors.muted} style={styles.chatInput}
                  multiline textAlignVertical="top" keyboardAppearance="dark" />
                <Pressable accessibilityRole="button" accessibilityLabel="Add local message"
                  accessibilityState={{ disabled: !chat.ready || !chatDraft.trim() }} disabled={!chat.ready || !chatDraft.trim()}
                  onPress={chat.send} style={({ pressed }) => [styles.sendButton, (!chat.ready || !chatDraft.trim()) && styles.sendButtonDisabled, pressed && styles.pressed]}>
                  <Text style={styles.sendText}>↑</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : (
          <ScrollView key={tab} ref={screenScroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {tab === "Ecosystem" && <>
              <View style={styles.card}>
                {/* Ecosystem's masthead carries her (v22, her own Freeform
                    composition): still no separate header bar above it —
                    instead the masthead itself is the arrangement she
                    drew: her bubble at top-left, beside it the Ecosystem
                    eyebrow, the Living Atlas title, and the one regions
                    line. She is the page's single Lucy, and the bubble
                    taps through to her call exactly as the header bubble
                    does on the other pages. */}
                <View style={styles.mastheadRow}>
                  <Pressable accessibilityRole="button" accessibilityLabel="Call Lucy"
                    onPress={openCall}
                    style={({ pressed }) => [styles.mastheadBubble, pressed && styles.pressed]}>
                    <LucyBubble size={96} pulse={pulse} speaking={speaking} boundary={wordBoundary} reducedMotion={reduceMotion} />
                  </Pressable>
                  <View style={styles.heroCopy}>
                    <SectionLabel>Ecosystem</SectionLabel>
                    <Text accessibilityRole="header" style={styles.sectionTitle}>Living Atlas</Text>
                    <Text style={styles.metricLabel}>{atlasFocused ? (REGION_NAMES[region.id] ?? region.label) : `${REGIONS.length} regions · ${concepts.length} concepts`}</Text>
                  </View>
                </View>
                <View style={styles.atlasToolbar}>
                  {atlasFocused ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Back to atlas overview"
                      onPress={() => { setAtlasFocused(false); setConceptId(null); }} style={styles.overviewBack}>
                      <Text serif style={styles.backButtonText}>‹ All regions</Text>
                    </Pressable>
                  ) : <Text serif style={styles.toolbarNote}>Her mind, mapped live</Text>}
                  <View style={styles.depthControl}>
                    <Text serif style={styles.depthLabel}>Depth</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Decrease map depth" accessibilityState={{ disabled: depth === 1 }} disabled={depth === 1} onPress={() => setDepth(value => Math.max(1, value - 1))} style={[styles.depthButton, depth === 1 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>−</Text></Pressable>
                    <Text serif style={styles.depthValue}>{depth}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Increase map depth" accessibilityState={{ disabled: depth === 4 }} disabled={depth === 4} onPress={() => setDepth(value => Math.min(4, value + 1))} style={[styles.depthButton, depth === 4 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>+</Text></Pressable>
                  </View>
                </View>
                {selectedConcept && (
                  <View style={styles.breadcrumbs}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Go up one concept level" onPress={goUp} style={styles.backButton}>
                      <Text serif style={styles.backButtonText}>‹ Back</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Return to ${region.label}`} onPress={() => setConceptId(null)} style={styles.breadcrumbLink}>
                      <Text serif style={styles.breadcrumbText}>{REGION_NAMES[region.id] ?? region.label}</Text>
                    </Pressable>
                    {selectedTrail.slice(0, -1).map(item => (
                      <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Go to ${item.label}`} onPress={() => setConceptId(item.id)} style={styles.breadcrumbLink}>
                        <Text serif style={styles.breadcrumbText}>› {item.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                <EcosystemMap focusId={atlasFocused ? selectedConcept?.id ?? region.id : undefined}
                  depth={depth} seed={atlasSeed} reducedMotion={reduceMotion}
                  onSelect={(id, owner) => id === owner ? chooseRegion(id) : chooseConcept(id, owner)} />
              </View>

              <View style={styles.searchCard}>
                <View style={styles.searchRow}>
                  <Text style={styles.searchGlyph}>⌕</Text>
                  <TextInput accessibilityLabel="Search concepts across the atlas" value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} placeholder="Search the atlas" keyboardAppearance="dark" placeholderTextColor={colors.muted} style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} />
                  {!!search && <Pressable accessibilityRole="button" accessibilityLabel="Clear atlas search" hitSlop={8} onPress={() => setSearch("")} style={styles.clearSearch}><Text style={styles.clearSearchText}>×</Text></Pressable>}
                </View>
                {search.trim().length > 0 && <View style={styles.results}>
                  {results.length > 0 && <Text style={styles.resultSummary}>Showing {results.length} of {matchingConcepts.length} matches</Text>}
                  {results.length === 0 ? <Text style={styles.noResults}>No matching concepts found across the atlas.</Text> : results.map(result => {
                    const parentRegion = REGIONS.find(item => item.id === result.regionId)!;
                    return <Pressable key={result.id} accessibilityRole="button" accessibilityLabel={`Open ${result.label} in ${parentRegion.label}`} onPress={() => {
                      chooseConcept(result.id, result.regionId);
                      Keyboard.dismiss();
                      screenScroll.current?.scrollTo({ y: 0 });
                    }} style={styles.resultRow}>
                      <View style={[styles.resultMark, { backgroundColor: parentRegion.color }]} />
                      <View style={{ flex: 1 }}><Text serif style={styles.resultTitle}>{result.label}</Text><Text numberOfLines={2} style={styles.resultMeta}>{parentRegion.label} · {result.description}</Text></View>
                      <Text style={styles.arrow}>↗</Text>
                    </Pressable>;
                  })}
                </View>}
              </View>

              {atlasFocused && <View style={styles.detailCard}>
                <SectionLabel>{selectedConcept ? "Concept" : "Region"}</SectionLabel>
                <Text accessibilityRole="header" style={styles.detailTitle}>{selectedConcept?.label ?? region.label}</Text>
                <Text style={styles.detailBody}>{selectedConcept ? selectedConcept.description : region.description}</Text>
                {branches.length > 0 && (
                  <>
                    <Text serif style={styles.branchHeading}>{selectedConcept ? "Sub-branches" : "Explore a branch"}</Text>
                    <View style={styles.branchWrap}>
                      {branches.map(child => <ActionPill key={child.id} label={child.label} onPress={() => chooseConcept(child.id)} />)}
                    </View>
                  </>
                )}
                {branches.length === 0 && <Text style={styles.leafNote}>End of this branch</Text>}
                <View style={styles.connectionArea}>
                  <Text serif style={styles.branchHeading}>Connected regions</Text>
                  <View style={styles.branchWrap}>
                    {region.connections.map(id => {
                      const connected = REGIONS.find(item => item.id === id)!;
                      return <ActionPill key={id} label={connected.label} onPress={() => {
                        chooseRegion(id);
                        screenScroll.current?.scrollTo({ y: 0 });
                      }} />;
                    })}
                  </View>
                </View>
              </View>}
            </>}

            {tab === "Presence" && <View style={styles.flex}>
              <View style={styles.masthead}>
                <SectionLabel>Presence</SectionLabel>
                <Text accessibilityRole="header" style={styles.heroTitle}>In the room</Text>
                <Text style={styles.introText}>{silent ? "Silent mode on" : "Silent mode off"}</Text>
              </View>
              <View style={styles.presenceAction}>
                <CallAction label={presenceActive ? "Deactivate presence preview" : "Activate presence preview"}
                  selected={presenceActive} onPress={() => setPresenceActive(value => !value)} />
              </View>
              <SectionLabel>Senses</SectionLabel>
              <View style={styles.settingsCard}>
                <View style={styles.settingRow}>
                  <View style={styles.settingCopy}>
                    <Text serif style={styles.settingTitle}>Microphone</Text>
                    <Text style={styles.settingSub}>{mic ? "Recording on this device" : "Records audio locally when enabled"}</Text>
                  </View>
                  <Switch accessibilityLabel="Live microphone input" disabled={micPending} value={mic}
                    onValueChange={toggleMicrophone} trackColor={inputTrackColor} />
                </View>
                <View style={styles.settingRow}>
                  <View style={styles.settingCopy}>
                    <Text serif style={styles.settingTitle}>Camera</Text>
                    <Text style={styles.settingSub}>Live front camera preview on this screen</Text>
                  </View>
                  <Switch accessibilityLabel="Live camera preview" disabled={cameraPending} value={camera}
                    onValueChange={enabled => enabled ? void enableCamera(() => setCamera(true)) : setCamera(false)}
                    trackColor={inputTrackColor} />
                </View>
                <View style={styles.settingRow}>
                  <View style={styles.settingCopy}>
                    <Text serif style={styles.settingTitle}>Screen preview</Text>
                    <Text style={styles.settingSub}>Screen sharing requires a native broadcast extension.</Text>
                  </View>
                  <Switch accessibilityLabel="Screen input, interface preview only" value={screen}
                    onValueChange={setScreen} trackColor={inputTrackColor} />
                </View>
                <View style={[styles.settingRow, styles.settingLast]}><View style={styles.settingCopy}><Text serif style={styles.settingTitle}>Silent presence</Text><Text style={styles.settingSub}>Never initiates speech</Text></View><Switch accessibilityLabel="Silent presence preference" accessibilityHint="This is a local interface preference only." value={silent} onValueChange={setSilent} trackColor={inputTrackColor} /></View>
              </View>
              {camera && (
                <CameraView style={styles.cameraPreview} facing="front"
                  onMountError={({ message }) => { setCamera(false); Alert.alert("Camera unavailable", message); }} />
              )}
              <View style={styles.privacyCard}>
                <Text serif style={styles.privacyTitle}>{mic || camera ? "Local inputs enabled" : "Local device inputs"}</Text>
                <Text style={styles.detailBody}>Microphone recordings and camera previews stay on this device. Use the switches to stop each input.</Text>
              </View>
            </View>}

            {tab === "Controls" && <View style={styles.flex}>
              <View style={styles.masthead}>
                <SectionLabel>Controls</SectionLabel>
                <Text accessibilityRole="header" style={styles.heroTitle}>Rooms</Text>
                <Text style={styles.introText}>Tap a room to see what it’s for.</Text>
              </View>
              <View style={styles.roomsCard}>
                {ROOMS.map(room => {
                  const open = expandedRoom === room.id;
                  return <View key={room.id} style={styles.roomBlock}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`${open ? "Collapse" : "Expand"} ${room.name} room details`} accessibilityHint="Shows the purpose of this standalone room placeholder." accessibilityState={{ expanded: open }} onPress={() => setExpandedRoom(open ? null : room.id)} style={styles.roomRow}>
                      <View style={styles.roomEmblem}>
                        <Svg accessible={false} width={20} height={20} viewBox="0 0 20 20">
                          <Path d={ROOM_ICONS[room.id]} fill="none" stroke={colors.muted} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
                        </Svg>
                      </View>
                      <View style={styles.roomCopy}><Text serif style={styles.settingTitle}>{room.name}</Text><Text style={styles.settingSub}>{room.verbs}</Text></View>
                      <Text style={styles.roomChevron}>{open ? "−" : "+"}</Text>
                    </Pressable>
                    {open && <View style={styles.roomDetail}><Text style={styles.roomDescription}>{room.description}</Text><Text serif style={styles.roomState}>Room preview</Text></View>}
                  </View>;
                })}
              </View>
            </View>}

          </ScrollView>
        )}
      </KeyboardAvoidingView>
      <View style={styles.tabGroup} accessibilityRole="tablist">
        <TabButton label="Ecosystem" selected={tab === "Ecosystem"} onPress={() => switchTab("Ecosystem")} />
        <TabButton label="Chat" selected={tab === "Chat"} onPress={() => switchTab("Chat")} />
        <TabButton label="Presence" selected={tab === "Presence"} onPress={() => switchTab("Presence")} />
        <TabButton label="Controls" selected={tab === "Controls"} onPress={() => switchTab("Controls")} />
      </View>
      {tab === "Chat" && historyOpen && <ConversationDrawer
        threads={chat.threads} active={chat.active?.id} reducedMotion={reduceMotion}
        onClose={() => setHistoryOpen(false)} onCreate={() => changeConversation()} onSelect={changeConversation} />}
    </SafeAreaView>
    </FontReadyContext.Provider>
  );
}

const inputTrackColor = { false: "#424242", true: "#7B858C" };

const colors = {
  surface: mirror.base,
  line: glass.edge,
  text: ink.primary,
  muted: ink.body,
  accent: ink.accent,
};

/** Display lettering is recessed into the mirror and lit from within by
 *  SurfaceText; styles only carry size and weight, never a raised color. */
const displayType = {
  color: ink.display,
  fontWeight: "700",
} as const;

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.surface },
  flex: { flex: 1 },
  header: {
    alignSelf: "center", width: "100%", maxWidth: 680, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 11,
    zIndex: 2,
  },
  tabGroup: {
    alignSelf: "center", width: "97%", maxWidth: 660, flexDirection: "row", alignItems: "center",
    backgroundColor: glass.fillStrong,
    borderWidth: 1, borderColor: glass.edge, borderRadius: 24,
    boxShadow: glass.shadow,
    marginBottom: 6, paddingHorizontal: 6, paddingTop: 4, paddingBottom: 5,
  },
  brand: { color: ink.display, fontWeight: "900", fontSize: 44, lineHeight: 48, letterSpacing: 0.4 },
  tab: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: 4,
    minHeight: 47, paddingHorizontal: 2, paddingVertical: 5,
  },
  tabIndicator: { position: "absolute", top: 0, width: 32, height: 2, borderRadius: 2, backgroundColor: colors.accent },
  tabText: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: "600", textAlign: "center" },
  tabTextSelected: { color: colors.accent },
  pressed: { opacity: 0.72 },
  // Bottom clearance is generous on purpose (fix 4): every scrollable
  // page's last card finishes well clear of the floating tab dock —
  // nothing is ever sliced by it.
  content: { width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 17, paddingTop: 12, paddingBottom: 112 },
  heroTitle: { ...displayType, fontSize: 38, letterSpacing: -0.6, flexShrink: 1 },
  card: { paddingVertical: 4 },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  atlasMasthead: { paddingHorizontal: 2, marginBottom: 1 },
  metricLabel: { color: colors.muted, fontSize: 13, fontWeight: "500", marginBottom: 3 },
  overviewBack: { alignSelf: "flex-start", minHeight: 40, justifyContent: "center" },
  sectionEyebrow: { color: colors.accent, fontSize: 14, letterSpacing: 1.3, fontWeight: "700" },
  sectionTitle: { ...displayType, fontSize: 32, flexShrink: 1, marginRight: 6, letterSpacing: -0.55 },
  depthControl: { flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 0 },
  depthLabel: { color: colors.muted, fontSize: 14, fontWeight: "600", marginRight: 3 },
  depthButton: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  depthButtonText: {
    color: colors.accent, fontSize: 18, lineHeight: 28, width: 30, textAlign: "center",
  },
  depthButtonDisabled: { opacity: 0.38 },
  depthValue: { color: colors.text, fontSize: 16, fontWeight: "700", minWidth: 10, textAlign: "center" },
  detailCard: {
    marginTop: 17, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 18,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  detailTitle: { color: colors.text, fontSize: 28, letterSpacing: -0.25, marginTop: 5, fontWeight: "700" },
  breadcrumbs: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 6, paddingHorizontal: 3, paddingBottom: 6 },
  breadcrumbLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 5 },
  breadcrumbText: { color: colors.muted, fontSize: 13 },
  detailBody: { color: colors.muted, fontSize: 18, lineHeight: 24, marginTop: 6 },
  backButton: { minHeight: 44, paddingHorizontal: 9, justifyContent: "center" },
  backButtonText: { color: colors.accent, fontSize: 14, fontWeight: "600" },
  branchHeading: { color: colors.accent, fontSize: 16, marginTop: 12, marginBottom: 7, fontWeight: "700" },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pill: {
    minHeight: 44, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 999, backgroundColor: glass.fillSoft, borderWidth: 1, borderColor: glass.edge,
  },
  pillText: { color: colors.accent, fontSize: 16, fontWeight: "600" },
  leafNote: { color: colors.muted, fontSize: 16, marginTop: 11 },
  connectionArea: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 14 },
  searchCard: {
    marginTop: 10, paddingHorizontal: 9, borderRadius: 18,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  searchRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 2, minHeight: 48 },
  searchGlyph: { color: colors.accent, fontSize: 22, marginRight: 8 },
  searchInput: { flex: 1, color: colors.text, fontSize: 18, paddingVertical: 10 },
  clearSearch: { minWidth: 40, minHeight: 44, alignItems: "center", justifyContent: "center" },
  clearSearchText: { color: colors.muted, fontSize: 22 },
  results: { paddingHorizontal: 12, paddingBottom: 5 },
  resultSummary: { color: colors.muted, fontSize: 15, paddingVertical: 5 },
  resultRow: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  resultMark: { width: 4, height: 28, borderRadius: 4 },
  resultTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  resultMeta: { color: colors.muted, fontSize: 15, lineHeight: 17, marginTop: 3 },
  noResults: { color: colors.muted, fontSize: 16, paddingVertical: 12 },
  arrow: { color: colors.accent, fontSize: 17 },
  callAction: {
    minHeight: 44, paddingHorizontal: 10, justifyContent: "center",
  },
  callButton: {
    minHeight: 44, paddingHorizontal: 4, paddingVertical: 3, flexBasis: "31%", flexGrow: 1,
    borderRadius: 13, backgroundColor: glass.fillSoft, borderWidth: 1, borderColor: glass.edge,
  },
  callButtonLabel: { color: colors.text, fontSize: 13, textAlign: "center" },
  callActionSelected: { backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 18 },
  callActionLabel: { color: colors.accent, fontSize: 15, fontWeight: "600" },
  bubbleButton: { alignSelf: "stretch", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 2, marginBottom: 10 },
  heroLucy: { width: "27%", aspectRatio: 1 },
  heroLucySmall: { width: "21%", aspectRatio: 1 },
  heroCopy: { flex: 1, minWidth: 0 },
  atlasToolbar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 10, paddingVertical: 2, marginBottom: 8, borderRadius: 16,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  toolbarNote: { color: colors.muted, fontSize: 14, fontWeight: "600" },
  // The presence preview toggle is a button, not a caption: glass fill,
  // a lit edge, and pill shape give it a tappable affordance.
  presenceAction: {
    alignSelf: "flex-start", marginTop: 10, marginBottom: 14, paddingHorizontal: 12,
    borderRadius: 999, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edgeBright,
    boxShadow: glass.shadowSoft,
  },
  masthead: { paddingHorizontal: 2, marginBottom: 10 },
  mastheadRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 2, marginBottom: 10 },
  mastheadBubble: { width: 96, height: 96, alignItems: "center", justifyContent: "center" },
  cameraPreview: { width: "100%", height: 200, borderRadius: 14, overflow: "hidden", marginTop: 8 },
  chatScreen: {
    flex: 1, width: "100%", maxWidth: 680, alignSelf: "center",
    flexDirection: "row", gap: 10, paddingHorizontal: 12, paddingVertical: 10,
  },
  chatRailWrap: { overflow: "hidden", alignSelf: "stretch" },
  chatRail: {
    width: 92, alignSelf: "flex-start", alignItems: "stretch", gap: 6, paddingVertical: 10, paddingHorizontal: 7,
    borderRadius: 22, backgroundColor: glass.fill,
    borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  railFold: {
    alignItems: "center", justifyContent: "center", minHeight: 38, marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line,
  },
  railFoldText: { color: colors.muted, fontSize: 12.5, fontWeight: "600" },
  chatRailHandleWrap: { position: "absolute", left: 0, top: 0 },
  chatRailHandle: {
    width: 28, minHeight: 118, alignItems: "center", justifyContent: "center", gap: 7,
    paddingVertical: 12, borderRadius: 15, backgroundColor: glass.fill,
    borderWidth: 1, borderColor: glass.edgeBright, boxShadow: glass.shadowSoft,
  },
  chatRailHandleChevron: { color: colors.accent, fontSize: 19, lineHeight: 20, fontWeight: "700" },
  railButton: {
    alignItems: "center", justifyContent: "center", gap: 4,
    minHeight: 62, paddingVertical: 7, borderRadius: 16,
  },
  railButtonSelected: { backgroundColor: "rgba(255,255,255,0.09)" },
  railLabel: { color: colors.muted, fontSize: 12, lineHeight: 15, fontWeight: "600", textAlign: "center" },
  railLabelSelected: { color: colors.accent },
  railCallStack: {
    gap: 5, marginTop: 4, paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line,
  },
  railAction: {
    minHeight: 40, justifyContent: "center", paddingHorizontal: 4, borderRadius: 12,
    backgroundColor: glass.fillSoft, borderWidth: 1, borderColor: glass.edge,
  },
  railActionSelected: { backgroundColor: "rgba(255,255,255,0.12)" },
  railActionLabel: { color: colors.text, fontSize: 12.5, textAlign: "center", fontWeight: "600" },
  railNote: { color: colors.muted, fontSize: 10.5, lineHeight: 14, textAlign: "center", paddingTop: 3 },
  chatMain: { flex: 1, minWidth: 0 },
  chatTitleBar: { paddingHorizontal: 4, paddingBottom: 8 },
  chatTitle: { ...displayType, fontSize: 21, letterSpacing: -0.26 },
  chatWindow: { flex: 1, marginBottom: 10 },
  chatContent: { flexGrow: 1, paddingBottom: 4 },
  statusText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  chatWelcome: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 16 },
  welcomeLucy: { width: "68%", aspectRatio: 1, marginBottom: 14 },
  welcomeTitle: {
    color: colors.muted, fontWeight: "500", fontSize: 17, letterSpacing: 0, textAlign: "center",
  },
  introText: { color: colors.muted, fontSize: 18, lineHeight: 24, marginTop: 3 },
  screenIntro: { paddingHorizontal: 4, paddingVertical: 11, marginBottom: 8 },
  messageWrap: { alignItems: "flex-end", paddingHorizontal: 4, marginVertical: 5 },
  messageTime: { color: colors.muted, fontSize: 14, marginBottom: 4, marginRight: 3 },
  messageBubble: {
    maxWidth: "88%", backgroundColor: "rgba(255,255,255,0.075)", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18,
  },
  messageText: { color: colors.text, fontSize: 19, lineHeight: 25 },
  chatComposer: {
    flexDirection: "row", alignItems: "flex-end", gap: 4, padding: 5,
    borderRadius: 24, backgroundColor: glass.fillStrong,
    borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadow,
  },
  chatInput: {
    flex: 1, color: colors.text, fontSize: 19, minHeight: 44, maxHeight: 110,
    paddingHorizontal: 9, paddingTop: 11, paddingBottom: 8,
  },
  sendButton: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent,
    alignItems: "center", justifyContent: "center", marginLeft: 5,
  },
  sendButtonDisabled: { opacity: 0.42 },
  sendText: { color: "#27212B", fontSize: 23, fontWeight: "700" },
  settingsCard: {
    marginTop: 8,
    paddingHorizontal: 14, paddingVertical: 4, borderRadius: 18,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  settingRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  settingLast: { borderBottomWidth: 0 },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { color: colors.text, fontSize: 19, fontWeight: "600" },
  settingSub: { color: colors.muted, fontSize: 16, lineHeight: 21, marginTop: 2 },
  privacyCard: {
    marginTop: 14, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 18,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  privacyTitle: { color: colors.accent, fontSize: 14, fontWeight: "700" },
  roomsCard: { gap: 10 },
  roomBlock: {
    width: "100%", paddingHorizontal: 14, borderRadius: 18,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  roomRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  roomEmblem: {
    width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center",
    backgroundColor: glass.fillSoft, borderWidth: 1, borderColor: glass.edge,
  },
  roomCopy: { flex: 1 },
  roomChevron: { color: colors.accent, fontSize: 20, paddingHorizontal: 5 },
  roomDetail: { paddingTop: 2, paddingHorizontal: 2, paddingBottom: 14 },
  roomDescription: { color: colors.muted, fontSize: 18, lineHeight: 24 },
  roomState: { color: colors.accent, fontSize: 14, marginTop: 8 },
});

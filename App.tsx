import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo, Alert, Animated, AppState, Keyboard, ScrollView, View, Pressable, TextInput,
  StyleSheet, Switch, Platform, KeyboardAvoidingView, Text, useWindowDimensions,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions, type CameraType } from "expo-camera";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { StatusBar } from "expo-status-bar";
import * as Speech from "expo-speech";
import LucyScene from "./src/components/LucyScene";
import { LucyBubble } from "./src/components/LucyBubble";
import { EcosystemMap } from "./src/components/EcosystemMap";
import { allConcepts, findConcept, findConceptTrail, REGIONS } from "./src/data/ecosystem";

type Tab = "Ecosystem" | "Chat" | "Presence" | "Controls";
type Message = { id: number; text: string; time: string };
type Room = { id: string; name: string; verbs: string; description: string };

const LUCY_AVATAR = require("./assets/lucy-companions.png");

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
  return <Text style={styles.sectionEyebrow}>{children.toUpperCase()}</Text>;
}

function ActionPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <Text style={styles.pillText}>{label}</Text>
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
      <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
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
      <Text style={[styles.callActionLabel, compact && styles.callButtonLabel]}>{label}</Text>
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
  const visibleHeight = useVisibleHeight();
  const { height: windowHeight } = useWindowDimensions();
  const bubbleSize = Math.min(116, Math.max(94, Math.floor((visibleHeight ?? windowHeight) * 0.18)));
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [regionId, setRegionId] = useState("mind");
  const [atlasFocused, setAtlasFocused] = useState(false);
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [wordBoundary, setWordBoundary] = useState(0);
  const speechRun = useRef(0);
  const messageSequence = useRef(0);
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
  const [depth, setDepth] = useState(1);
  const pulse = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(true);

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
    if (tab !== "Chat" || messages.length === 0 || callActive) return;
    const frame = requestAnimationFrame(() => chatScroll.current?.scrollToEnd({ animated: false }));
    return () => cancelAnimationFrame(frame);
  }, [tab, messages, callActive]);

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
    requestAnimationFrame(() => chatScroll.current?.scrollTo({ y: 0, animated: false }));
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
    chatScroll.current?.scrollTo({ y: 0, animated: true });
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

  const sendMessage = () => {
    const value = chatDraft.trim();
    if (!value) return;
    const id = ++messageSequence.current;
    setMessages(current => [...current.slice(-99), { id, text: value, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }]);
    setChatDraft("");
  };

  return (
    <SafeAreaView style={[styles.safe, visibleHeight === undefined ? styles.flex : { height: visibleHeight, flexShrink: 0 }]}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={styles.metal} importantForAccessibility="no-hide-descendants">
        <LucyScene variant="metal" speaking={false} boundary={0} reducedMotion={reduceMotion} />
        <View style={styles.surfaceShade} />
      </View>
      {tab !== "Chat" && <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Call Lucy"
          onPress={openCall} style={({ pressed }) => [styles.identity, pressed && styles.pressed]}>
          <View style={styles.avatarBubble}>
            <Animated.View
              style={[styles.bubbleWater, {
                transform: [
                  { translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, -2] }) },
                  { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ["-6deg", "5deg"] }) },
                ],
              }]}
            />
            <Animated.Image
              source={LUCY_AVATAR}
              resizeMode="contain"
              accessible={false}
              style={[styles.avatar, {
                transform: [
                  { translateX: pulse.interpolate({ inputRange: [0, 1], outputRange: [-3, 3] }) },
                  { translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [2, -3] }) },
                  { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ["-5deg", "7deg"] }) },
                ],
              }]}
            />
            <View style={styles.bubbleGlint} />
          </View>
          <Text numberOfLines={1} style={styles.brand}>Lucy</Text>
        </Pressable>
      </View>}

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {tab === "Chat" ? (
          <View style={styles.chatScreen}>
            <ScrollView
              ref={chatScroll}
              style={styles.chatWindow}
              contentContainerStyle={styles.chatContent}
              onContentSizeChange={() => { if (messages.length > 0 && !callActive && !speaking) chatScroll.current?.scrollToEnd({ animated: false }); }}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.callDock}>
                <View style={styles.callHeader}>
                  <Text accessibilityRole="header" style={styles.callTitle}>{callActive ? "Call preview" : "Chat"}</Text>
                  {callActive ? <CallAction label="End call" disabled={cameraPending} onPress={closeCall} /> : (
                    <View style={styles.localStatus}>
                      <View style={styles.statusDot} />
                      <Text style={styles.statusText}>On this device</Text>
                    </View>
                  )}
                </View>
                <View style={styles.bubbleRow}>
                  <View style={styles.callColumn}>
                    {callActive && <>
                      <CallAction compact label="Front camera" disabled={cameraPending} selected={callFacing === "front"}
                        onPress={() => callFacing === "front" ? setCallFacing(null) : void enableCamera(() => setCallFacing("front"))} />
                      <CallAction compact label="Back camera" disabled={cameraPending} selected={callFacing === "back"}
                        onPress={() => callFacing === "back" ? setCallFacing(null) : void enableCamera(() => setCallFacing("back"))} />
                      <CallAction compact label="Share screen" disabled />
                    </>}
                  </View>
                  <Pressable accessibilityRole={callActive ? "image" : "button"} accessibilityLabel={callActive ? "Lucy in her water bubble" : "Call Lucy"}
                    disabled={callActive} onPress={openCall} style={styles.bubbleButton}>
                    <LucyBubble size={bubbleSize} pulse={pulse} speaking={speaking} boundary={wordBoundary} reducedMotion={reduceMotion} />
                  </Pressable>
                  <View style={styles.callColumn}>
                    {callActive && <>
                      <CallAction compact label={callMuted ? "Unmute" : "Mute"} selected={callMuted} onPress={() => setCallMuted(value => !value)} />
                      <CallAction compact label={callRecording ? "Stop recording" : "Record preview"} selected={callRecording}
                        onPress={() => setCallRecording(value => !value)} />
                      <CallAction compact label="Silence" selected={callSilenced} onPress={() => setCallSilenced(value => !value)} />
                    </>}
                  </View>
                </View>
              </View>
              {callActive && (
                <View style={styles.callStage}>
                  <Text style={styles.callNote}>Camera stays on this device.</Text>
                  {callFacing && (
                    <CameraView
                      key={callFacing}
                      style={styles.cameraPreview}
                      facing={callFacing}
                      onMountError={({ message }) => { setCallFacing(null); Alert.alert("Camera unavailable", message); }}
                    />
                  )}
                </View>
              )}
              {messages.length === 0 && !callActive && (
                <View style={styles.chatWelcome}>
                  <Text accessibilityRole="header" style={styles.welcomeTitle}>Start a conversation</Text>
                </View>
              )}
              {messages.map((message, index) => (
                <View key={message.id} style={styles.messageWrap}>
                  <Text style={styles.messageTime}>{message.time}</Text>
                  <View style={styles.messageBubble}><Text style={styles.messageText}>{message.text}</Text></View>
                  {index === messages.length - 1 && (
                    <Pressable accessibilityRole="button" accessibilityLabel={speaking ? "Stop reading" : "Read message aloud"}
                      style={styles.readButton} onPress={speaking ? stopSpeech : () => speakMessage(message.text)}>
                      <Text style={styles.readLabel}>{speaking ? "Stop reading" : "Read aloud"}</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </ScrollView>
            <View style={styles.chatComposer}>
              <TextInput accessibilityLabel="Write a local preview message" value={chatDraft} onChangeText={setChatDraft}
                maxLength={4000} placeholder="Write a message…" placeholderTextColor={colors.muted} style={styles.chatInput}
                multiline textAlignVertical="top" keyboardAppearance="dark" />
              <Pressable accessibilityRole="button" accessibilityLabel="Add local message"
                accessibilityState={{ disabled: !chatDraft.trim() }} disabled={!chatDraft.trim()}
                onPress={sendMessage} style={({ pressed }) => [styles.sendButton, !chatDraft.trim() && styles.sendButtonDisabled, pressed && styles.pressed]}>
                <Text style={styles.sendText}>↑</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <ScrollView key={tab} ref={screenScroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {tab === "Ecosystem" && <>
              <View style={styles.card}>
                <View style={styles.atlasMasthead}>
                  <View style={styles.cardHeading}>
                    <Text accessibilityRole="header" style={styles.sectionTitle}>Living Atlas</Text>
                    {atlasFocused && (
                      <View style={styles.depthControl}>
                        <Text style={styles.depthLabel}>Depth</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="Decrease map depth" accessibilityState={{ disabled: depth === 1 }} disabled={depth === 1} onPress={() => setDepth(value => Math.max(1, value - 1))} style={[styles.depthButton, depth === 1 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>−</Text></Pressable>
                        <Text style={styles.depthValue}>{depth}</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="Increase map depth" accessibilityState={{ disabled: depth === 2 }} disabled={depth === 2} onPress={() => setDepth(value => Math.min(2, value + 1))} style={[styles.depthButton, depth === 2 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>+</Text></Pressable>
                      </View>
                    )}
                  </View>
                  {atlasFocused ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Back to atlas overview"
                      onPress={() => { setAtlasFocused(false); setConceptId(null); }} style={styles.overviewBack}>
                      <Text style={styles.backButtonText}>‹ All regions</Text>
                    </Pressable>
                  ) : <Text style={styles.metricLabel}>{REGIONS.length} regions · {concepts.length} concepts</Text>}
                </View>
                {selectedConcept && (
                  <View style={styles.breadcrumbs}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Go up one concept level" onPress={goUp} style={styles.backButton}>
                      <Text style={styles.backButtonText}>‹ Back</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Return to ${region.label}`} onPress={() => setConceptId(null)} style={styles.breadcrumbLink}>
                      <Text style={styles.breadcrumbText}>{REGION_NAMES[region.id] ?? region.label}</Text>
                    </Pressable>
                    {selectedTrail.slice(0, -1).map(item => (
                      <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Go to ${item.label}`} onPress={() => setConceptId(item.id)} style={styles.breadcrumbLink}>
                        <Text style={styles.breadcrumbText}>› {item.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                {atlasFocused ? (
                  <EcosystemMap region={region} rootLabel={selectedConcept?.label ?? region.label}
                    children={branches} depth={depth} reducedMotion={reduceMotion}
                    zoom={1 + Math.min(selectedTrail.length, 2) * 0.36} onSelect={chooseConcept} />
                ) : (
                  <View style={styles.atlasOverview}>
                    <View style={styles.atlasGlobe}>
                      <EcosystemMap region={region} rootLabel="" children={[]} depth={1} overview
                        reducedMotion={reduceMotion} onSelect={chooseConcept} />
                    </View>
                    <View style={styles.atlasTiles}>
                      {REGIONS.map(item => (
                        <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Explore ${item.label}`}
                          onPress={() => chooseRegion(item.id)}
                          style={({ pressed }) => [styles.atlasTile, pressed && styles.pressed]}>
                          <View style={[styles.regionDot, { backgroundColor: item.color, boxShadow: `0 0 9px ${item.color}` }]} />
                          <Text numberOfLines={1} style={[styles.atlasTileLabel, { textShadowColor: item.color }]}>{REGION_NAMES[item.id] ?? item.label}</Text>
                          <Svg width={12} height={12} viewBox="0 0 12 12" accessible={false}>
                            <Path d="M3 9L9 3M4 3H9V8" fill="none" stroke="#B8E4EF" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
                          </Svg>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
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
                      <View style={{ flex: 1 }}><Text style={styles.resultTitle}>{result.label}</Text><Text numberOfLines={2} style={styles.resultMeta}>{parentRegion.label} · {result.description}</Text></View>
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
                    <Text style={styles.branchHeading}>{selectedConcept ? "Sub-branches" : "Explore a branch"}</Text>
                    <View style={styles.branchWrap}>
                      {branches.map(child => <ActionPill key={child.id} label={child.label} onPress={() => chooseConcept(child.id)} />)}
                    </View>
                  </>
                )}
                {branches.length === 0 && <Text style={styles.leafNote}>End of this branch</Text>}
                <View style={styles.connectionArea}>
                  <Text style={styles.branchHeading}>Connected regions</Text>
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
              <View style={styles.screenIntro}>
                <Text accessibilityRole="header" style={styles.heroTitle}>Presence</Text>
                <Text style={styles.introText}>{silent ? "Silent mode on" : "Silent mode off"}</Text>
                <View style={styles.presenceAction}>
                  <CallAction label={presenceActive ? "Deactivate presence preview" : "Activate presence preview"}
                    selected={presenceActive} onPress={() => setPresenceActive(value => !value)} />
                </View>
              </View>
              <View style={styles.settingsCard}>
                <View style={styles.settingRow}>
                  <View style={styles.settingCopy}>
                    <Text style={styles.settingTitle}>Microphone</Text>
                    <Text style={styles.settingSub}>{mic ? "Recording on this device" : "Records audio locally when enabled"}</Text>
                  </View>
                  <Switch accessibilityLabel="Live microphone input" disabled={micPending} value={mic}
                    onValueChange={toggleMicrophone} trackColor={inputTrackColor} />
                </View>
                <View style={styles.settingRow}>
                  <View style={styles.settingCopy}>
                    <Text style={styles.settingTitle}>Camera</Text>
                    <Text style={styles.settingSub}>Live front camera preview on this screen</Text>
                  </View>
                  <Switch accessibilityLabel="Live camera preview" disabled={cameraPending} value={camera}
                    onValueChange={enabled => enabled ? void enableCamera(() => setCamera(true)) : setCamera(false)}
                    trackColor={inputTrackColor} />
                </View>
                <View style={styles.settingRow}>
                  <View style={styles.settingCopy}>
                    <Text style={styles.settingTitle}>Screen preview</Text>
                    <Text style={styles.settingSub}>Screen sharing requires a native broadcast extension.</Text>
                  </View>
                  <Switch accessibilityLabel="Screen input, interface preview only" value={screen}
                    onValueChange={setScreen} trackColor={inputTrackColor} />
                </View>
                <View style={[styles.settingRow, styles.settingLast]}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Silent presence</Text><Text style={styles.settingSub}>Never initiates speech</Text></View><Switch accessibilityLabel="Silent presence preference" accessibilityHint="This is a local interface preference only." value={silent} onValueChange={setSilent} trackColor={inputTrackColor} /></View>
              </View>
              {camera && (
                <CameraView style={styles.cameraPreview} facing="front"
                  onMountError={({ message }) => { setCamera(false); Alert.alert("Camera unavailable", message); }} />
              )}
              <View style={styles.privacyCard}>
                <Text style={styles.privacyTitle}>{mic || camera ? "Local inputs enabled" : "Local device inputs"}</Text>
                <Text style={styles.detailBody}>Microphone recordings and camera previews stay on this device. Use the switches to stop each input.</Text>
              </View>
            </View>}

            {tab === "Controls" && <View style={styles.flex}>
              <View style={styles.screenIntro}>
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
                      <View style={styles.roomCopy}><Text style={styles.settingTitle}>{room.name}</Text><Text style={styles.settingSub}>{room.verbs}</Text></View>
                      <Text style={styles.roomChevron}>{open ? "−" : "+"}</Text>
                    </Pressable>
                    {open && <View style={styles.roomDetail}><Text style={styles.roomDescription}>{room.description}</Text><Text style={styles.roomState}>Room preview</Text></View>}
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
    </SafeAreaView>
  );
}

const inputTrackColor = { false: "#424C54", true: "#80C1D9" };

const colors = {
  surface: "#0C1216",
  line: "rgba(176,206,225,0.23)",
  text: "#F0F6FA",
  muted: "#C5D2DC",
  accent: "#FFC38E",
};

const raisedType = {
  color: colors.text,
  fontWeight: "700",
  textShadowColor: "rgba(0,0,0,0.30)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 1,
} as const;

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.surface },
  flex: { flex: 1 },
  metal: { ...StyleSheet.absoluteFill, backgroundColor: colors.surface },
  surfaceShade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(4,10,14,0.20)" },
  header: {
    alignSelf: "center", width: "100%", maxWidth: 680, paddingHorizontal: 16, paddingVertical: 8,
    flexDirection: "row", alignItems: "center", backgroundColor: "rgba(5,13,18,0.78)",
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
  },
  tabGroup: {
    alignSelf: "center", width: "100%", maxWidth: 680, flexDirection: "row", alignItems: "center",
    backgroundColor: "#0E181D", borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    paddingHorizontal: 6, paddingTop: 2, paddingBottom: 3,
  },
  identity: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10 },
  avatarBubble: {
    width: 42, height: 42, borderRadius: 21, overflow: "hidden", alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(143,222,251,0.14)", borderWidth: 1, borderColor: "rgba(158,224,251,0.58)",
    boxShadow: "inset 0 1px 4px rgba(255,255,255,0.56), 0 3px 10px rgba(139,214,244,0.15)",
  },
  bubbleWater: {
    position: "absolute", left: -5, right: -5, top: "44%", bottom: -5, borderTopLeftRadius: 22,
    borderTopRightRadius: 16, backgroundColor: "rgba(115,177,198,0.28)",
    borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.85)",
  },
  bubbleGlint: {
    position: "absolute", top: 4, left: 6, width: 20, height: 12, borderRadius: 12,
    borderTopWidth: 1.5, borderTopColor: "rgba(255,255,255,0.95)", transform: [{ rotate: "-30deg" }],
  },
  avatar: { width: 36, height: 35 },
  brand: { ...raisedType, fontSize: 22, lineHeight: 25, letterSpacing: -0.3 },
  tab: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: 4,
    minHeight: 47, paddingHorizontal: 2, paddingVertical: 5,
  },
  tabIndicator: { position: "absolute", top: -3, width: 32, height: 2, borderRadius: 2, backgroundColor: colors.accent },
  tabText: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "600", textAlign: "center" },
  tabTextSelected: { color: colors.accent },
  pressed: { opacity: 0.72 },
  content: { width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 17, paddingTop: 12, paddingBottom: 26 },
  heroTitle: { ...raisedType, fontSize: 32, letterSpacing: -0.6, flexShrink: 1 },
  card: { paddingVertical: 4 },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  atlasMasthead: {
    borderRadius: 13, paddingHorizontal: 11, paddingVertical: 8, marginBottom: 12,
    backgroundColor: "rgba(6,17,23,0.74)",
  },
  metricLabel: { color: colors.muted, fontSize: 13, fontWeight: "500", marginBottom: 3 },
  overviewBack: { alignSelf: "flex-start", minHeight: 40, justifyContent: "center" },
  atlasOverview: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 7 },
  atlasGlobe: { flex: 1.22, overflow: "hidden", borderRadius: 16 },
  atlasTiles: { flex: 1, gap: 6 },
  atlasTile: {
    minHeight: 44, alignItems: "center", flexDirection: "row", gap: 6, paddingHorizontal: 9,
    borderRadius: 10, borderColor: "rgba(217,242,255,0.30)", borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(10,27,34,0.78)",
    boxShadow: "inset 0 1px 0 rgba(222,251,255,0.16), 0 3px 10px rgba(0,8,12,0.25)",
  },
  atlasTileLabel: { color: "#F4FBFD", fontSize: 14, fontWeight: "600", flex: 1, textShadowRadius: 5, textShadowOffset: { width: 0, height: 0 } },
  sectionEyebrow: { color: colors.accent, fontSize: 14, letterSpacing: 1.3, fontWeight: "700" },
  sectionTitle: { ...raisedType, fontSize: 27, flexShrink: 1, marginRight: 6, letterSpacing: -0.55 },
  depthControl: { flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 0 },
  depthLabel: { color: colors.muted, fontSize: 14, fontWeight: "600", marginRight: 3 },
  depthButton: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  depthButtonText: {
    color: colors.accent, fontSize: 18, lineHeight: 28, width: 30, textAlign: "center",
  },
  depthButtonDisabled: { opacity: 0.38 },
  depthValue: { color: colors.text, fontSize: 16, fontWeight: "700", minWidth: 10, textAlign: "center" },
  regionDot: { width: 5, height: 5, borderRadius: 3 },
  detailCard: { marginTop: 15, padding: 12, borderRadius: 13, backgroundColor: "rgba(6,17,23,0.74)" },
  detailTitle: { color: colors.text, fontSize: 28, letterSpacing: -0.25, marginTop: 5, fontWeight: "700" },
  breadcrumbs: { backgroundColor: "rgba(6,17,23,0.74)", borderRadius: 9, flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 6, paddingHorizontal: 3, paddingBottom: 6 },
  breadcrumbLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 5 },
  breadcrumbText: { color: colors.muted, fontSize: 13 },
  detailBody: { color: colors.muted, fontSize: 18, lineHeight: 24, marginTop: 6 },
  backButton: { minHeight: 44, paddingHorizontal: 9, justifyContent: "center" },
  backButtonText: { color: colors.accent, fontSize: 14, fontWeight: "600" },
  branchHeading: { color: colors.accent, fontSize: 16, marginTop: 12, marginBottom: 7, fontWeight: "700" },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pill: {
    minHeight: 44, justifyContent: "center", paddingHorizontal: 10, paddingVertical: 6,
  },
  pillText: { color: colors.accent, fontSize: 19, fontWeight: "600" },
  leafNote: { color: colors.muted, fontSize: 16, marginTop: 11 },
  connectionArea: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 14 },
  searchCard: { marginTop: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 9, borderRadius: 12, backgroundColor: "rgba(6,17,23,0.81)" },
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
    minHeight: 44, paddingHorizontal: 4, paddingVertical: 3,
    backgroundColor: "rgba(30,47,56,0.79)", borderColor: colors.line, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10,
  },
  callButtonLabel: { color: colors.text, fontSize: 13, textAlign: "center" },
  callActionSelected: { backgroundColor: "rgba(255,178,128,0.20)", borderRadius: 10, borderColor: colors.accent },
  callActionLabel: { color: colors.accent, fontSize: 15, fontWeight: "600" },
  callStage: { gap: 3, marginTop: 8, paddingHorizontal: 8, paddingBottom: 10, borderRadius: 9, backgroundColor: "rgba(6,17,23,0.70)" },
  callHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  callNote: { color: colors.muted, fontSize: 15, lineHeight: 17, marginTop: 2 },
  callTitle: { ...raisedType, fontSize: 22, letterSpacing: -0.36, paddingVertical: 8 },
  callDock: {
    borderRadius: 18, paddingHorizontal: 9, paddingBottom: 9,
    backgroundColor: "rgba(6,17,23,0.78)",
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
  },
  bubbleRow: { flexDirection: "row", alignItems: "center", gap: 9, justifyContent: "space-between" },
  callColumn: { flex: 1, gap: 4 },
  bubbleButton: { alignItems: "center", justifyContent: "center" },
  presenceAction: { alignSelf: "flex-start", marginTop: 8 },
  cameraPreview: { width: "100%", height: 200, borderRadius: 14, overflow: "hidden", marginTop: 8 },
  chatScreen: { flex: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: 17, paddingVertical: 12 },
  chatWindow: { flex: 1, marginBottom: 10 },
  chatContent: { flexGrow: 1, paddingBottom: 4 },
  localStatus: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#8AE3C9" },
  statusText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  readButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  readLabel: { color: colors.accent, fontSize: 16, fontWeight: "600" },
  chatWelcome: { alignSelf: "flex-start", marginTop: 11, paddingVertical: 8, paddingHorizontal: 11, borderRadius: 9, backgroundColor: "rgba(6,17,23,0.81)" },
  welcomeTitle: {
    color: colors.muted, fontWeight: "500", fontSize: 16, letterSpacing: 0,
  },
  introText: { color: colors.muted, fontSize: 18, lineHeight: 24, marginTop: 3 },
  screenIntro: { paddingHorizontal: 11, paddingVertical: 11, marginBottom: 8, borderRadius: 13, backgroundColor: "rgba(6,17,23,0.78)" },
  messageWrap: { alignItems: "flex-end", paddingHorizontal: 4, marginVertical: 5 },
  messageTime: { color: colors.muted, fontSize: 14, marginBottom: 4, marginRight: 3 },
  messageBubble: { maxWidth: "88%", backgroundColor: "rgba(21,36,49,0.88)", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18 },
  messageText: { color: colors.text, fontSize: 19, lineHeight: 25 },
  chatComposer: {
    flexDirection: "row", alignItems: "flex-end", gap: 4, padding: 5,
    borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, backgroundColor: "#17242B",
    boxShadow: "inset 0 1px 0 rgba(219,244,255,0.18), 0 5px 20px rgba(0,0,0,0.40)",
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
  settingsCard: { paddingHorizontal: 14, backgroundColor: "rgba(23,37,42,0.82)", borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  settingRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  settingLast: { borderBottomWidth: 0 },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { color: colors.text, fontSize: 19, fontWeight: "600" },
  settingSub: { color: colors.muted, fontSize: 16, lineHeight: 21, marginTop: 2 },
  privacyCard: { marginTop: 16, padding: 10, borderRadius: 11, backgroundColor: "rgba(6,17,23,0.78)" },
  privacyTitle: { color: colors.accent, fontSize: 14, fontWeight: "700" },
  roomsCard: { backgroundColor: "rgba(6,17,23,0.78)", borderRadius: 13, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingHorizontal: 4, rowGap: 4 },
  roomBlock: { width: "100%", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  roomRow: { flexDirection: "row", alignItems: "center", paddingVertical: 9, gap: 12 },
  roomEmblem: {
    width: 22, height: 41, alignItems: "center", justifyContent: "center",
  },
  roomCopy: { flex: 1 },
  roomChevron: { color: colors.accent, fontSize: 20, paddingHorizontal: 5 },
  roomDetail: { paddingTop: 2, paddingHorizontal: 2, paddingBottom: 14 },
  roomDescription: { color: colors.muted, fontSize: 18, lineHeight: 24 },
  roomState: { color: colors.accent, fontSize: 14, marginTop: 8 },
});

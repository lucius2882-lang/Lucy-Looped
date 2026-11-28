import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo, Alert, Animated, AppState, Keyboard, ScrollView, View, Text, Pressable, TextInput,
  Image, StyleSheet, Switch, Platform, KeyboardAvoidingView,
} from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions, type CameraType } from "expo-camera";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { StatusBar } from "expo-status-bar";
import { EcosystemMap } from "./src/components/EcosystemMap";
import { allConcepts, findConcept, findConceptTrail, REGIONS } from "./src/data/ecosystem";

type Tab = "Ecosystem" | "Chat" | "Presence" | "Controls";
type Palette = { greeting: string; sky: string; glow: string };
type Message = { id: number; text: string; time: string };
type Room = { id: string; name: string; verbs: string; description: string };

const LUCY_ART = require("./assets/lucy.jpg");
const PALACE_ART = require("./assets/palace.jpg");
const ROOM_ART: Partial<Record<string, number>> = {
  library: require("./assets/library.jpg"),
  gym: require("./assets/gym.jpg"),
};

const TAB_ICONS: Record<Tab, string> = {
  Ecosystem: "M10 2 L12 8 L18 10 L12 12 L10 18 L8 12 L2 10 L8 8 Z",
  Chat: "M4 4 H16 A2 2 0 0 1 18 6 V12 A2 2 0 0 1 16 14 H9 L5 17 V14 H4 A2 2 0 0 1 2 12 V6 A2 2 0 0 1 4 4 Z M6 9 H14",
  Presence: "M2 10 C6 3 14 3 18 10 C14 17 6 17 2 10 Z M10 7 A3 3 0 1 0 10 13 A3 3 0 1 0 10 7 Z",
  Controls: "M3 5 H17 M3 10 H17 M3 15 H17 M7 3 V7 M13 8 V12 M8 13 V17",
};
const ROOM_ICONS: Record<string, string> = {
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

function getPalette(date = new Date()): Palette {
  const hour = date.getHours();
  if (hour >= 5 && hour < 10) return { greeting: "Morning light", sky: "#13101D", glow: "#5F2F55" };
  if (hour >= 10 && hour < 16) return { greeting: "Daylight", sky: "#0C1020", glow: "#283B6C" };
  if (hour >= 16 && hour < 20) return { greeting: "Golden hour", sky: "#150D19", glow: "#653A40" };
  return { greeting: "After dark", sky: "#0A0815", glow: "#392567" };
}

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
      style={({ pressed }) => [styles.tab, selected && styles.tabSelected, pressed && styles.pressed]}
    >
      <Svg accessible={false} width={19} height={19} viewBox="0 0 20 20">
        <Path d={TAB_ICONS[label]} fill="none" stroke={selected ? "#FBD6AD" : "#C4ADD9"} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function CallAction({ label, selected = false, disabled = false, onPress }: {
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
      style={({ pressed }) => [styles.callAction, selected && styles.callActionSelected, (disabled || pressed) && styles.pressed]}
    >
      <Text style={styles.callActionLabel}>{label}</Text>
    </Pressable>
  );
}

function ArtworkShade({ id }: { id: string }) {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#11091E" stopOpacity="0" />
          <Stop offset="0.40" stopColor="#11091E" stopOpacity="0.10" />
          <Stop offset="1" stopColor="#11091E" stopOpacity="1" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <LucyInterface />
    </SafeAreaProvider>
  );
}

function LucyInterface() {
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [regionId, setRegionId] = useState("mind");
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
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
  const [palette, setPalette] = useState<Palette>(() => getPalette());
  const [depth, setDepth] = useState(2);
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
    const refresh = () => setPalette(getPalette());
    refresh();
    const timer = setInterval(refresh, 60_000);
    const appStateSubscription = AppState.addEventListener("change", state => {
      appActive.current = state !== "background";
      if (state === "active") {
        refresh();
      } else if (state === "background") {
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
      clearInterval(timer);
      appStateSubscription.remove();
    };
  }, [recorder]);

  useEffect(() => {
    if (tab !== "Chat" || (messages.length === 0 && !callActive)) return;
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

  const toggleCall = () => {
    setCallActive(!callActive);
    setCallFacing(null);
  };

  const chooseRegion = (id: string) => {
    setRegionId(id);
    setConceptId(null);
  };

  const chooseConcept = (id: string, nextRegionId = regionId) => {
    if (nextRegionId !== regionId) setRegionId(nextRegionId);
    setConceptId(id);
    setSearch("");
  };

  const goUp = () => {
    setConceptId(selectedTrail[selectedTrail.length - 2]?.id ?? null);
  };

  const sendMessage = () => {
    const value = chatDraft.trim();
    if (!value) return;
    const id = ++messageSequence.current;
    setMessages(current => [...current.slice(-99), { id, text: value, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }]);
    setChatDraft("");
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.sky }]}>
      <StatusBar style="light" />
      <Animated.View pointerEvents="none" style={[styles.ambient, {
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] }),
      }]}>
        <Svg width="100%" height={320}>
          <Defs>
            <LinearGradient id="ambientLight" x1="0%" y1="0%" x2="25%" y2="100%">
              <Stop offset="0" stopColor={palette.glow} stopOpacity="0.68" />
              <Stop offset="1" stopColor={palette.glow} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#ambientLight)" />
        </Svg>
      </Animated.View>
      <View style={styles.header}>
        <View style={styles.identity}>
          <Image source={LUCY_ART} style={styles.avatar} accessible={false} />
          <View style={styles.identityCopy}>
            <Text numberOfLines={1} style={styles.brand}>Lucy Looped</Text>
            <Text style={styles.eyebrow}>{palette.greeting}</Text>
          </View>
        </View>
        <View style={styles.status}><View style={styles.statusDot} /><Text style={styles.statusText}>Standalone</Text></View>
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {(["Ecosystem", "Chat", "Presence", "Controls"] as Tab[]).map(item => (
          <TabButton key={item} label={item} selected={tab === item} onPress={() => setTab(item)} />
        ))}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {tab === "Chat" ? (
          <View style={styles.chatScreen}>
            <View style={styles.screenHeading}>
              <Text accessibilityRole="header" style={styles.heroTitle}>Lucy Chat</Text>
              <CallAction label={callActive ? "End call preview" : "Call preview"} selected={callActive} disabled={cameraPending} onPress={toggleCall} />
            </View>
            <ScrollView
              ref={chatScroll}
              style={styles.chatWindow}
              contentContainerStyle={[styles.chatContent, messages.length === 0 && !callActive && styles.chatEmpty]}
              onContentSizeChange={() => { if (messages.length > 0 || callActive) chatScroll.current?.scrollToEnd({ animated: false }); }}
              onLayout={() => { if (messages.length > 0 || callActive) chatScroll.current?.scrollToEnd({ animated: false }); }}
              keyboardShouldPersistTaps="handled"
            >
              {messages.length === 0 && !callActive && (
                <View style={styles.chatArtwork}>
                  <Image source={LUCY_ART} style={styles.artworkImage} resizeMode="cover" accessible={false} />
                  <ArtworkShade id="chatShade" />
                  <View style={styles.chatArtworkCopy}>
                    <Text style={styles.artworkTitle}>Start a conversation</Text>
                    <Text style={styles.artworkBody}>Messages stay in this preview.</Text>
                  </View>
                </View>
              )}
              {messages.map(message => (
                <View key={message.id} style={styles.messageWrap}>
                  <Text style={styles.messageTime}>{message.time}</Text>
                  <View style={styles.messageBubble}><Text style={styles.messageText}>{message.text}</Text></View>
                </View>
              ))}
              {callActive && (
                <View style={styles.callStage}>
                  <View style={styles.callIdentity}>
                    <Animated.View style={{
                      transform: [{ translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }],
                    }}>
                      <Image source={LUCY_ART} style={styles.callPortrait} accessible={false} />
                    </Animated.View>
                    <View style={styles.settingCopy}>
                      <Text style={styles.settingTitle}>Lucy · Call preview</Text>
                      <Text style={styles.settingSub}>Camera preview stays on this device. Call controls preview the interface.</Text>
                    </View>
                  </View>
                  {callFacing && (
                    <CameraView
                      key={callFacing}
                      style={styles.cameraPreview}
                      facing={callFacing}
                      onMountError={({ message }) => { setCallFacing(null); Alert.alert("Camera unavailable", message); }}
                    />
                  )}
                  <View style={styles.callActions}>
                    <CallAction label="Front camera" disabled={cameraPending} selected={callFacing === "front"}
                      onPress={() => callFacing === "front" ? setCallFacing(null) : void enableCamera(() => setCallFacing("front"))} />
                    <CallAction label="Back camera" disabled={cameraPending} selected={callFacing === "back"}
                      onPress={() => callFacing === "back" ? setCallFacing(null) : void enableCamera(() => setCallFacing("back"))} />
                    <CallAction label="Share screen" disabled />
                    <CallAction label={callMuted ? "Unmute" : "Mute"} selected={callMuted} onPress={() => setCallMuted(value => !value)} />
                    <CallAction label={callRecording ? "Stop record preview" : "Record preview"} selected={callRecording}
                      onPress={() => setCallRecording(value => !value)} />
                    <CallAction label="Silence" selected={callSilenced} onPress={() => setCallSilenced(value => !value)} />
                  </View>
                </View>
              )}
            </ScrollView>
            <View style={styles.chatComposer}>
              <TextInput accessibilityLabel="Write a local preview message" value={chatDraft} onChangeText={setChatDraft}
                maxLength={4000} placeholder="Write a message…" placeholderTextColor="#B8A7C9" style={styles.chatInput}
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
                <View style={styles.cardHeading}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>Living Atlas</Text>
                  <View style={styles.depthControl}>
                    <Text style={styles.depthLabel}>Depth</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Decrease map depth" accessibilityState={{ disabled: depth === 1 }} disabled={depth === 1} onPress={() => setDepth(value => Math.max(1, value - 1))} style={[styles.depthButton, depth === 1 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>−</Text></Pressable>
                    <Text style={styles.depthValue}>{depth}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Increase map depth" accessibilityState={{ disabled: depth === 2 }} disabled={depth === 2} onPress={() => setDepth(value => Math.min(2, value + 1))} style={[styles.depthButton, depth === 2 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>+</Text></Pressable>
                  </View>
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
                <EcosystemMap region={region} rootLabel={selectedConcept?.label ?? region.label} children={branches} depth={depth} onSelect={chooseConcept} />
                <View style={styles.regionTabs} accessibilityRole="tablist">
                  {REGIONS.map(item => (
                    <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={`Show ${item.label} region`} accessibilityState={{ selected: regionId === item.id }} onPress={() => chooseRegion(item.id)} style={({ pressed }) => [
                      styles.regionTab, regionId === item.id && [styles.regionTabSelected, { borderColor: item.color }], pressed && styles.pressed,
                    ]}>
                      <View style={[styles.regionDot, { backgroundColor: item.color }]} />
                      <Text style={[styles.regionTabText, regionId === item.id && styles.regionTabTextSelected]}>{REGION_NAMES[item.id] ?? item.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.searchCard}>
                <View style={styles.searchRow}>
                  <Text style={styles.searchGlyph}>⌕</Text>
                  <TextInput accessibilityLabel="Search concepts across the atlas" value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} placeholder="Search the atlas" keyboardAppearance="dark" placeholderTextColor="#A796B8" style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} />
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

              <View style={styles.detailCard}>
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
              </View>
            </>}

            {tab === "Presence" && <View style={styles.flex}>
              <View style={styles.presenceVisual}>
                <Image source={LUCY_ART} style={styles.presenceImage} resizeMode="cover" accessible={false} />
                <Svg pointerEvents="none" style={styles.presenceFade} width={220} height={220}>
                  <Defs>
                    <LinearGradient id="presenceEdge" x1="0%" y1="0%" x2="35%" y2="0%">
                      <Stop offset="0" stopColor="#171022" />
                      <Stop offset="1" stopColor="#171022" stopOpacity="0" />
                    </LinearGradient>
                  </Defs>
                  <Rect width="100%" height="100%" fill="url(#presenceEdge)" />
                </Svg>
                <ArtworkShade id="presenceShade" />
                <View style={styles.artworkCopy}>
                  <Text accessibilityRole="header" style={styles.artworkTitle}>Presence</Text>
                  <Text style={styles.artworkBody}>{silent ? "Silent mode on" : "Silent mode off"} · Local settings</Text>
                  <View style={styles.presenceAction}>
                    <CallAction label={presenceActive ? "Deactivate presence preview" : "Activate presence preview"}
                      selected={presenceActive} onPress={() => setPresenceActive(value => !value)} />
                  </View>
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
                <View style={[styles.settingRow, styles.settingLast]}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Silent presence</Text><Text style={styles.settingSub}>Never initiates speech</Text></View><Switch accessibilityLabel="Silent presence preference" accessibilityHint="This is a local interface preference only." value={silent} thumbColor={silent ? "#EEDFFF" : "#E5DFED"} onValueChange={setSilent} trackColor={{ false: "#4B405D", true: "#8A54CB" }} /></View>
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
              <View style={styles.roomHero}>
                <Image source={PALACE_ART} style={styles.artworkImage} resizeMode="cover" accessible={false} />
                <ArtworkShade id="roomsShade" />
                <View style={styles.artworkCopy}>
                  <Text accessibilityRole="header" style={styles.artworkTitle}>Lucy’s Rooms</Text>
                  <Text style={styles.artworkBody}>Select a room to explore its purpose.</Text>
                </View>
              </View>
              <View style={styles.roomsCard}>
                {ROOMS.map((room, index) => {
                  const open = expandedRoom === room.id;
                  return <View key={room.id} style={[styles.roomBlock, index === ROOMS.length - 1 && styles.roomBlockLast]}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`${open ? "Collapse" : "Expand"} ${room.name} room details`} accessibilityHint="Shows the purpose of this standalone room placeholder." accessibilityState={{ expanded: open }} onPress={() => setExpandedRoom(open ? null : room.id)} style={styles.roomRow}>
                      {ROOM_ART[room.id] ? (
                        <Image source={ROOM_ART[room.id]} style={styles.roomThumbnail} accessible={false} />
                      ) : (
                        <View style={styles.roomEmblem}>
                          <Svg accessible={false} width={20} height={20} viewBox="0 0 20 20">
                            <Path d={ROOM_ICONS[room.id]} fill="none" stroke={colors.accent} strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
                          </Svg>
                        </View>
                      )}
                      <View style={styles.roomCopy}><Text style={styles.settingTitle}>{room.name}</Text><Text style={styles.settingSub}>{room.verbs}</Text></View>
                      <Text style={styles.roomChevron}>{open ? "−" : "+"}</Text>
                    </Pressable>
                    {open && <View style={styles.roomDetail}>{ROOM_ART[room.id] ? <Image source={ROOM_ART[room.id]} style={styles.roomArtwork} accessible={false} /> : null}<Text style={styles.roomDescription}>{room.description}</Text><Text style={styles.roomState}>Room preview</Text></View>}
                  </View>;
                })}
              </View>
            </View>}

          </ScrollView>
        )}
      </KeyboardAvoidingView>

    </SafeAreaView>
  );
}

const inputTrackColor = { false: "#4B405D", true: "#8A54CB" };

const colors = {
  panel: "#171022",
  raised: "#211632",
  line: "#443257",
  text: "#F9F2FE",
  muted: "#CBBADD",
  gold: "#FFE1BA",
  accent: "#D8AFF8",
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  ambient: { position: "absolute", top: 0, left: 0, right: 0 },
  header: {
    alignSelf: "center", width: "100%", maxWidth: 600, paddingHorizontal: 16, paddingVertical: 10,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8,
  },
  identity: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1 },
  identityCopy: { flex: 1 },
  avatar: { width: 43, height: 43, borderRadius: 14, borderWidth: 1, borderColor: "#BA93D0" },
  brand: { color: colors.text, fontSize: 19, fontWeight: "700", letterSpacing: -0.35 },
  eyebrow: { color: colors.muted, fontSize: 12, marginTop: 1 },
  status: {
    flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#1E142C",
    borderRadius: 22, paddingHorizontal: 9, paddingVertical: 6, borderWidth: 1, borderColor: colors.line,
  },
  statusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#B9DFCE" },
  statusText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  tabs: {
    flexDirection: "row", alignSelf: "center", width: "100%", maxWidth: 568,
    paddingHorizontal: 4, paddingVertical: 3, backgroundColor: "#181124",
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line,
  },
  tab: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: 4,
    minHeight: 49, paddingHorizontal: 2, paddingVertical: 5, borderRadius: 10,
  },
  tabSelected: { backgroundColor: "#382449" },
  tabText: { color: colors.muted, fontSize: 11, fontWeight: "600", textAlign: "center" },
  tabTextSelected: { color: colors.gold },
  pressed: { opacity: 0.72 },
  content: { width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 12, paddingTop: 12, paddingBottom: 26 },
  heroTitle: { color: colors.text, fontSize: 28, letterSpacing: -0.7, fontWeight: "700", flexShrink: 1 },
  card: { backgroundColor: colors.panel, borderRadius: 20, borderWidth: 1, borderColor: "#5B436C", padding: 7 },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 6, marginBottom: 4 },
  sectionEyebrow: { color: colors.accent, fontSize: 11, letterSpacing: 1.3, fontWeight: "700" },
  sectionTitle: { color: colors.text, fontSize: 25, flexShrink: 1, marginRight: 6, letterSpacing: -0.7, fontWeight: "700" },
  depthControl: { flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 0 },
  depthLabel: { color: colors.muted, fontSize: 11, fontWeight: "600", marginRight: 3 },
  depthButton: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  depthButtonText: {
    color: colors.gold, fontSize: 18, lineHeight: 28, width: 30, textAlign: "center",
    overflow: "hidden", borderRadius: 7, backgroundColor: "#342246",
  },
  depthButtonDisabled: { opacity: 0.38 },
  depthValue: { color: colors.text, fontSize: 13, fontWeight: "700", minWidth: 10, textAlign: "center" },
  regionTabs: { flexDirection: "row", flexWrap: "wrap", gap: 2, marginTop: 6 },
  regionTab: {
    flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 4,
    minHeight: 44, paddingHorizontal: 4, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: "transparent",
  },
  regionTabSelected: { backgroundColor: "#2D2041" },
  regionDot: { width: 5, height: 5, borderRadius: 3 },
  regionTabText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  regionTabTextSelected: { color: colors.text },
  detailCard: { marginTop: 12, backgroundColor: colors.panel, borderRadius: 17, borderWidth: 1, borderColor: colors.line, padding: 15 },
  detailTitle: { color: colors.text, fontSize: 22, letterSpacing: -0.45, marginTop: 5, fontWeight: "700" },
  breadcrumbs: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 6, paddingHorizontal: 3, paddingBottom: 6 },
  breadcrumbLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 5 },
  breadcrumbText: { color: colors.muted, fontSize: 13 },
  detailBody: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6 },
  backButton: { minHeight: 44, paddingHorizontal: 9, justifyContent: "center" },
  backButtonText: { color: colors.gold, fontSize: 14, fontWeight: "600" },
  branchHeading: { color: colors.accent, fontSize: 13, marginTop: 12, marginBottom: 7, fontWeight: "700" },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pill: {
    minHeight: 44, justifyContent: "center", paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised,
  },
  pillText: { color: colors.text, fontSize: 13 },
  leafNote: { color: colors.muted, fontSize: 13, marginTop: 11 },
  connectionArea: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 14 },
  searchCard: { marginTop: 10, backgroundColor: colors.panel, borderRadius: 13, borderWidth: 1, borderColor: colors.line },
  searchRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 11, minHeight: 48 },
  searchGlyph: { color: colors.accent, fontSize: 22, marginRight: 8 },
  searchInput: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 10 },
  clearSearch: { minWidth: 40, minHeight: 44, alignItems: "center", justifyContent: "center" },
  clearSearchText: { color: colors.muted, fontSize: 22 },
  results: { paddingHorizontal: 12, paddingBottom: 5 },
  resultSummary: { color: colors.muted, fontSize: 12, paddingVertical: 5 },
  resultRow: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  resultMark: { width: 4, height: 28, borderRadius: 4 },
  resultTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  resultMeta: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  noResults: { color: colors.muted, fontSize: 13, paddingVertical: 12 },
  arrow: { color: colors.accent, fontSize: 17 },
  screenHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  callAction: {
    minHeight: 44, paddingHorizontal: 9, borderRadius: 10, borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.raised, justifyContent: "center",
  },
  callActionSelected: { borderColor: colors.accent, backgroundColor: "#382449" },
  callActionLabel: { color: colors.gold, fontSize: 12, fontWeight: "600" },
  callStage: { gap: 10, padding: 10 },
  callIdentity: { flexDirection: "row", gap: 10, alignItems: "center" },
  callPortrait: { width: 55, height: 55, borderRadius: 15 },
  callActions: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  presenceAction: { alignSelf: "flex-start", marginTop: 8 },
  cameraPreview: { width: "100%", height: 200, borderRadius: 14, overflow: "hidden", marginTop: 8 },
  chatScreen: { flex: 1, width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 12, paddingVertical: 12 },
  chatWindow: {
    flex: 1, marginTop: 10, marginBottom: 9, borderRadius: 17, overflow: "hidden",
    backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line,
  },
  chatContent: { flexGrow: 1, justifyContent: "flex-end", padding: 8 },
  chatEmpty: { padding: 0 },
  chatArtwork: { flexGrow: 1, minHeight: 250, overflow: "hidden", justifyContent: "flex-end" },
  artworkImage: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
  chatArtworkCopy: { padding: 13 },
  artworkTitle: { color: colors.text, fontSize: 26, fontWeight: "700", letterSpacing: -0.45 },
  artworkBody: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 2 },
  artworkCopy: { padding: 15 },
  messageWrap: { alignItems: "flex-end", paddingHorizontal: 4, marginVertical: 5 },
  messageTime: { color: colors.muted, fontSize: 11, marginBottom: 4, marginRight: 3 },
  messageBubble: { maxWidth: "88%", backgroundColor: "#392751", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  messageText: { color: colors.text, fontSize: 15, lineHeight: 21 },
  chatComposer: {
    flexDirection: "row", alignItems: "flex-end", backgroundColor: colors.raised,
    borderRadius: 15, padding: 5, borderWidth: 1, borderColor: colors.line,
  },
  chatInput: {
    flex: 1, color: colors.text, fontSize: 16, minHeight: 44, maxHeight: 110,
    paddingHorizontal: 9, paddingTop: 11, paddingBottom: 8,
  },
  sendButton: {
    width: 44, height: 44, borderRadius: 11, backgroundColor: "#7546A3",
    alignItems: "center", justifyContent: "center", marginLeft: 5,
  },
  sendButtonDisabled: { opacity: 0.42 },
  sendText: { color: "#FFFFFF", fontSize: 23, fontWeight: "700" },
  presenceVisual: {
    height: 220, justifyContent: "flex-end", marginBottom: 12, borderRadius: 16,
    overflow: "hidden", backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line,
  },
  presenceImage: { position: "absolute", right: 0, top: 0, height: 220, width: 220 },
  presenceFade: { position: "absolute", right: 0, top: 0 },
  settingsCard: { backgroundColor: colors.panel, borderRadius: 17, paddingHorizontal: 13, borderWidth: 1, borderColor: colors.line },
  settingRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  settingLast: { borderBottomWidth: 0 },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { color: colors.text, fontSize: 16, fontWeight: "600" },
  settingSub: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  privacyCard: { marginTop: 12, padding: 14, borderRadius: 17, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line },
  privacyTitle: { color: colors.gold, fontSize: 14, fontWeight: "700" },
  roomHero: {
    minHeight: 218, aspectRatio: 1.85, justifyContent: "flex-end", marginBottom: 12, backgroundColor: colors.panel,
    borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: colors.line,
  },
  roomsCard: { paddingHorizontal: 12, backgroundColor: colors.panel, borderRadius: 17, borderWidth: 1, borderColor: colors.line },
  roomBlock: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  roomBlockLast: { borderBottomWidth: 0 },
  roomRow: { flexDirection: "row", alignItems: "center", paddingVertical: 9, gap: 10 },
  roomThumbnail: { width: 47, height: 41, borderRadius: 7 },
  roomEmblem: {
    width: 47, height: 41, borderRadius: 7, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.line,
  },
  roomCopy: { flex: 1 },
  roomChevron: { color: colors.gold, fontSize: 20, paddingHorizontal: 5 },
  roomDetail: { paddingTop: 2, paddingHorizontal: 2, paddingBottom: 14 },
  roomArtwork: { width: "100%", height: 150, borderRadius: 10, marginBottom: 8 },
  roomDescription: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  roomState: { color: colors.accent, fontSize: 11, marginTop: 8 },
});

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AppState, Keyboard, SafeAreaView, ScrollView, View, Text, Pressable, TextInput,
  StyleSheet, Switch, Platform, KeyboardAvoidingView, Animated,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { EcosystemMap } from "./src/components/EcosystemMap";
import Svg, { Path, Circle } from "react-native-svg";
import { allConcepts, findConcept, findConceptTrail, REGIONS, type Concept, type Region } from "./src/data/ecosystem";

type Tab = "Ecosystem" | "Chat" | "Presence" | "Controls";
type Palette = { greeting: string; sky: string; glow: string; haze: string; reflect: string; note: string };
type Message = { id: number; text: string; time: string };
type Room = { id: string; name: string; verbs: string; description: string };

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
  if (hour >= 5 && hour < 10) return { greeting: "Morning light", sky: "#C4D0CC", glow: "#E6C9B7", haze: "#91B2AE", reflect: "#D6B7A8", note: "Cool daylight moving across the silver." };
  if (hour >= 10 && hour < 16) return { greeting: "Daylight", sky: "#B9CBC7", glow: "#E8D8C8", haze: "#85AAA5", reflect: "#C8B6A9", note: "Clear light. Open horizons." };
  if (hour >= 16 && hour < 20) return { greeting: "Golden hour", sky: "#BFAFA7", glow: "#DDAA8C", haze: "#789D9A", reflect: "#C58D79", note: "Warm reflections over the city." };
  return { greeting: "After dark", sky: "#9EAFB5", glow: "#A9B8C9", haze: "#6F9291", reflect: "#B18D8A", note: "Quiet silver, with the city beyond." };
}

function parentOf(region: Region, childId: string): Concept | null {
  const visit = (items: Concept[], parent: Concept | null): Concept | null => {
    for (const item of items) {
      if (item.id === childId) return parent;
      const result = visit(item.children, item);
      if (result) return result;
    }
    return null;
  };
  return visit(region.concepts, null);
}

function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionEyebrow}>{children.toUpperCase()}</Text>;
}

function ActionPill({ label, onPress, active = false }: { label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} hitSlop={4} onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

function TabButton({ label, selected, onPress }: { label: Tab; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected }} onPress={onPress} style={[styles.tab, selected && styles.tabSelected]}>
      <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
    </Pressable>
  );
}


function OctopusMark() {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const motion = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1800, useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1800, useNativeDriver: true }),
    ]));
    motion.start();
    return () => motion.stop();
  }, [bob]);
  return (
    <Animated.View style={[styles.octopusMark, { transform: [{ translateY: bob.interpolate({ inputRange: [0,1], outputRange: [2,-3] }) }, { scale: bob.interpolate({ inputRange: [0,1], outputRange: [0.985,1.015] }) }] }]}>
      <Svg width={190} height={108} viewBox="0 0 190 108">
        <Path d="M95 45 C76 36 65 18 42 19 C27 20 19 29 7 38 M95 48 C73 45 58 43 39 51 C26 57 19 66 8 73 M95 51 C77 59 70 72 54 82 C43 88 31 87 21 85 M95 43 C79 29 76 13 61 7 M95 43 C111 29 114 13 129 7 M95 45 C114 36 125 18 148 19 C163 20 171 29 183 38 M95 48 C117 45 132 43 151 51 C164 57 171 66 182 73 M95 51 C113 59 120 72 136 82 C147 88 159 87 169 85" fill="none" stroke="#6B172A" strokeWidth="7" strokeLinecap="round" opacity=".18"/>
        <Path d="M95 45 C76 36 65 18 42 19 C27 20 19 29 7 38 M95 48 C73 45 58 43 39 51 C26 57 19 66 8 73 M95 51 C77 59 70 72 54 82 C43 88 31 87 21 85 M95 43 C79 29 76 13 61 7 M95 43 C111 29 114 13 129 7 M95 45 C114 36 125 18 148 19 C163 20 171 29 183 38 M95 48 C117 45 132 43 151 51 C164 57 171 66 182 73 M95 51 C113 59 120 72 136 82 C147 88 159 87 169 85" fill="none" stroke="#B51F3C" strokeWidth="3.4" strokeLinecap="round"/>
        {[[42,19],[39,51],[54,82],[61,7],[129,7],[148,19],[151,51],[136,82]].map(([cx,cy],i)=><Circle key={i} cx={cx} cy={cy} r="2.1" fill="#F0C9D0"/>)}
        <Path d="M95 6 C78 6 66 18 66 34 C66 50 78 59 95 59 C112 59 124 50 124 34 C124 18 112 6 95 6Z" fill="#C91F42" stroke="#761329" strokeWidth="1.8"/>
        <Path d="M73 21 Q95 8 117 21" fill="none" stroke="#FFE5EA" strokeWidth="2" opacity=".95"/>
        <Path d="M70 14 L79 2 L88 11 L95 0 L103 11 L112 2 L120 14 L116 22 L74 22Z" fill="#F4E8F0" stroke="#9D6A83" strokeWidth="1.5" strokeLinejoin="round"/>
        <Path d="M79 2 L84 17 L95 0 L95 18 L103 11 L108 17 L112 2 M70 14 L120 14" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity=".95"/>
        <Path d="M95 0 L99 7 L95 13 L91 7Z" fill="#C91F42" stroke="#FFFFFF" strokeWidth=".8"/>

        <Path d="M80 37 L87 34 M103 34 L110 37" fill="none" stroke="#FFF1F3" strokeWidth="2.7" strokeLinecap="round"/>
        <Path d="M85 47 Q95 51 105 47" fill="none" stroke="#5E0D22" strokeWidth="2" strokeLinecap="round"/>
        <Path d="M73 57 Q95 67 117 57" fill="none" stroke="#FFE5EA" strokeWidth="1.2" opacity=".85"/>
        {Array.from({length:5},(_,i)=><Circle key={i+8} cx={78+i*8.5} cy={64+(i%2)*3} r="1.2" fill="#D8B49A" opacity=".9"/>)}
      </Svg>
    </Animated.View>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [regionId, setRegionId] = useState("mind");
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const messageSequence = useRef(0);
  const [mic, setMic] = useState(false);
  const [camera, setCamera] = useState(false);
  const [screen, setScreen] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [silent, setSilent] = useState(true);
  const [presenceActive, setPresenceActive] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [callMuted, setCallMuted] = useState(false);
  const [callRecording, setCallRecording] = useState(false);
  const [callSilenced, setCallSilenced] = useState(false);
  const [expandedRoom, setExpandedRoom] = useState<string | null>(null);
  const [palette, setPalette] = useState<Palette>(() => getPalette());
  const [depth, setDepth] = useState(2);
  const currentPulse = useRef(new Animated.Value(0)).current;
  const reverseCurrent = useRef(new Animated.Value(0)).current;
  const lightFlutter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const current = Animated.loop(Animated.sequence([
      Animated.timing(currentPulse, { toValue: 1, duration: 1500, useNativeDriver: true }),
      Animated.timing(currentPulse, { toValue: 0, duration: 1500, useNativeDriver: true }),
    ]));
    const reverse = Animated.loop(Animated.sequence([
      Animated.timing(reverseCurrent, { toValue: 1, duration: 1900, useNativeDriver: true }),
      Animated.timing(reverseCurrent, { toValue: 0, duration: 1900, useNativeDriver: true }),
    ]));
    const light = Animated.loop(Animated.sequence([
      Animated.timing(lightFlutter, { toValue: 1, duration: 2600, useNativeDriver: true }),
      Animated.timing(lightFlutter, { toValue: 0.25, duration: 2100, useNativeDriver: true }),
      Animated.timing(lightFlutter, { toValue: 0.7, duration: 1700, useNativeDriver: true }),
    ]));
    current.start(); reverse.start(); light.start();
    return () => { current.stop(); reverse.stop(); light.stop(); };
  }, [currentPulse, reverseCurrent, lightFlutter]);

  useEffect(() => {
    const refresh = () => setPalette(getPalette());
    refresh();
    const timer = setInterval(refresh, 60_000);
    const appStateSubscription = AppState.addEventListener("change", state => {
      if (state === "active") refresh();
      else {
        // Do not leave the microphone recording when the app is backgrounded.
        try { recorder.stop(); } catch { /* already stopped */ }
        setMic(false);
      }
    });
    return () => {
      clearInterval(timer);
      appStateSubscription.remove();
    };
  }, []);

  const region = REGIONS.find(item => item.id === regionId) ?? REGIONS[0];
  const selectedConcept = conceptId ? findConcept(region, conceptId) ?? null : null;
  const selectedTrail = conceptId ? findConceptTrail(region, conceptId) ?? [] : [];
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
    if (!enabled) {
      try { await recorder.stop(); } catch { /* recorder may already be stopped */ }
      setMic(false);
      return;
    }
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Microphone access is off", "Allow microphone access in iPhone Settings to use live audio input.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setMic(true);
    } catch (error) {
      setMic(false);
      Alert.alert("Microphone unavailable", error instanceof Error ? error.message : "The microphone could not be started.");
    }
  };

  const toggleCamera = async (enabled: boolean) => {
    if (!enabled) { setCamera(false); return; }
    try {
      const permission = cameraPermission?.granted ? cameraPermission : await requestCameraPermission();
      if (!permission.granted) {
        Alert.alert("Camera access is off", "Allow camera access in iPhone Settings to use the live camera preview.");
        return;
      }
      setCamera(true);
    } catch (error) {
      setCamera(false);
      Alert.alert("Camera unavailable", error instanceof Error ? error.message : "The camera could not be started.");
    }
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
    if (!conceptId) return;
    const parent = parentOf(region, conceptId);
    setConceptId(parent?.id ?? null);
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
      <StatusBar style="dark" />
      <View pointerEvents="none" style={styles.ambientField}>
        <View style={[styles.ambient, { backgroundColor: palette.glow }]} />
        <View style={[styles.ambientOrb, styles.ambientOrbLeft, { backgroundColor: palette.haze }]} />
        <View style={[styles.ambientOrb, styles.ambientOrbLower, { backgroundColor: palette.reflect }]} />
        <Animated.View style={[styles.fractalAtmosphere, { opacity: currentPulse.interpolate({ inputRange: [0,1], outputRange: [0.58,1] }) }]}>
        <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
          <Path d="M-30 680 C55 610 74 520 138 470 C204 419 244 442 292 374 C333 315 330 235 425 178" fill="none" stroke="#557F7D" strokeWidth="1.4" opacity=".34"/>
          <Path d="M-20 700 C62 632 88 548 148 496 C210 443 258 468 306 397 C352 329 344 260 420 208" fill="none" stroke="#F4E8DC" strokeWidth="2" opacity=".62"/>
          <Path d="M138 470 C112 419 91 394 45 375 M138 470 C164 419 185 386 225 354 M148 496 C117 514 82 542 61 588 M148 496 C183 516 211 552 229 602 M292 374 C259 336 245 303 246 263 M292 374 C333 371 359 389 405 427 M306 397 C280 438 274 474 286 521" fill="none" stroke="#A97965" strokeWidth="1.1" opacity=".42"/>
          <Path d="M45 375 C29 351 20 329 24 300 M45 375 C12 383 -2 401 -16 428 M225 354 C238 326 260 309 285 300 M225 354 C210 326 190 308 166 294 M61 588 C35 603 22 630 18 658 M61 588 C74 618 73 642 61 673 M229 602 C254 618 269 647 270 680 M229 602 C212 630 208 655 215 684 M246 263 C224 236 219 211 225 185 M246 263 C276 245 297 222 307 194 M405 427 C423 448 430 472 428 499 M405 427 C380 440 366 461 360 488" fill="none" stroke="#6D9995" strokeWidth="1" opacity=".5"/>
          {[[138,470],[148,496],[292,374],[45,375],[225,354],[61,588],[229,602],[246,263],[405,427],[24,300],[285,300],[18,658],[270,680],[307,194],[360,488]].map(([cx,cy],i)=><Circle key={i} cx={cx} cy={cy} r={i%3===0?3:1.8} fill={i%2===0?"#F7E8DC":"#557F7D"} opacity=".72"/>)}
          <Path d="M-10 150 C70 190 102 240 154 270 S248 315 310 270 S378 188 410 154" fill="none" stroke="#FFFFFF" strokeWidth=".8" opacity=".38"/>
          <Path d="M-10 170 C70 210 102 260 154 290 S248 335 310 290 S378 208 410 174" fill="none" stroke="#A97965" strokeWidth=".8" opacity=".24"/>
          <Path d="M-15 95 H38 Q54 95 54 111 V151 H92 Q108 151 108 167 V208 M405 88 H354 Q338 88 338 104 V142 H300 Q284 142 284 158 V192 M-12 520 H35 Q51 520 51 504 V472 H88 Q104 472 104 456 V425 M405 560 H355 Q339 560 339 544 V512 H301 Q285 512 285 496 V468" fill="none" stroke="#315F63" strokeWidth="5" opacity=".08" strokeLinecap="round" strokeLinejoin="round"/>
          <Path d="M-15 95 H38 Q54 95 54 111 V151 H92 Q108 151 108 167 V208 M405 88 H354 Q338 88 338 104 V142 H300 Q284 142 284 158 V192 M-12 520 H35 Q51 520 51 504 V472 H88 Q104 472 104 456 V425 M405 560 H355 Q339 560 339 544 V512 H301 Q285 512 285 496 V468" fill="none" stroke="#E8D0BD" strokeWidth="1.3" opacity=".8" strokeLinecap="round" strokeLinejoin="round"/>
          {[[54,111],[108,167],[338,104],[284,158],[51,504],[104,456],[339,544],[285,496]].map(([cx,cy],i)=><><Circle key={i} cx={cx} cy={cy} r="5" fill="#E9D4C2" opacity=".7"/><Circle key={i+20} cx={cx} cy={cy} r="2" fill="#477D7B"/></>)}
          <Path d="M0 745 C80 700 120 710 184 665 S300 626 390 680 M0 760 C80 715 120 725 184 680 S300 641 390 695" fill="none" stroke="#FFFFFF" strokeWidth="1.1" opacity=".45"/>

        </Svg>
        </Animated.View>
        <Animated.View style={[styles.movingLight, { opacity: lightFlutter.interpolate({ inputRange: [0,1], outputRange: [0.12,0.48] }), transform: [{ translateX: lightFlutter.interpolate({ inputRange: [0,1], outputRange: [-34,26] }) }, { translateY: lightFlutter.interpolate({ inputRange: [0,1], outputRange: [18,-24] }) }] }]} />
        <Animated.View style={[styles.currentSpark, { opacity: currentPulse.interpolate({ inputRange: [0,1], outputRange: [0.35,1] }), transform: [{ translateX: currentPulse.interpolate({ inputRange: [0,1], outputRange: [0,54] }) }, { translateY: currentPulse.interpolate({ inputRange: [0,1], outputRange: [0,56] }) }, { scale: currentPulse.interpolate({ inputRange: [0,1], outputRange: [0.7,1.25] }) }] }]} />
        <Animated.View style={[styles.currentSpark, styles.currentSparkReverse, { opacity: reverseCurrent.interpolate({ inputRange: [0,1], outputRange: [0.25,0.95] }), transform: [{ translateX: reverseCurrent.interpolate({ inputRange: [0,1], outputRange: [0,-54] }) }, { translateY: reverseCurrent.interpolate({ inputRange: [0,1], outputRange: [0,54] }) }, { scale: reverseCurrent.interpolate({ inputRange: [0,1], outputRange: [0.65,1.15] }) }] }]} />
      </View>
      {tab !== "Chat" && <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>L U C Y  /  L O O P E D</Text>
          <Text style={styles.brand}>A quieter kind of interface.</Text>
        </View>
        <View style={styles.status}><View style={styles.statusDot} /><Text style={styles.statusText}>STANDALONE</Text></View>
      </View>}

      <View style={styles.tabs} accessibilityRole="tablist">
        {(["Ecosystem", "Chat", "Presence", "Controls"] as Tab[]).map(item => (
          <TabButton key={item} label={item} selected={tab === item} onPress={() => setTab(item)} />
        ))}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {tab === "Chat" ? <View style={styles.chatPage}>{/* Chat owns the available height; the composer stays above the keyboard. */}
                  <View style={styles.chatLayout}>
            <View style={styles.chatIdentity}>
              <Text style={styles.chatIdentityLabel}>LUCY</Text>
              <OctopusMark />
              <Text style={styles.chatIdentitySub}>A LIVING, QUIET PRESENCE</Text>
            </View>
            <ScrollView style={styles.chatMessages} contentContainerStyle={styles.chatMessagesContent} keyboardShouldPersistTaps="handled">
              {messages.length === 0 && <Text style={styles.chatQuiet}>YOUR SPACE</Text>}
              {messages.map(message => <View key={message.id} style={styles.messageWrap}><Text style={styles.messageTime}>{message.time}</Text><View style={styles.messageBubble}><Text style={styles.messageText}>{message.text}</Text></View></View>)}
            </ScrollView>
            {callActive && <View style={styles.callStage}>
              <View style={styles.callRail}>
                <Pressable onPress={() => toggleCamera(true)} style={styles.callAction}><Text style={styles.callActionGlyph}>◉</Text><Text style={styles.callActionText}>FRONT</Text></Pressable>
                <Pressable onPress={() => toggleCamera(true)} style={styles.callAction}><Text style={styles.callActionGlyph}>◎</Text><Text style={styles.callActionText}>BACK</Text></Pressable>
                <Pressable disabled style={[styles.callAction, styles.callDisabled]}><Text style={styles.callActionGlyph}>▣</Text><Text style={styles.callActionText}>SHARE</Text></Pressable>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="End Lucy call" onPress={() => setCallActive(false)} style={styles.lucyCall}>
                <OctopusMark />
                <Text style={styles.lucyCallCaption}>LUCY · TAP TO END</Text>
              </Pressable>
              <View style={styles.callRail}>
                <Pressable onPress={() => setCallMuted(v => !v)} style={[styles.callAction, callMuted && styles.callActionOn]}><Text style={styles.callActionGlyph}>⌁</Text><Text style={styles.callActionText}>{callMuted ? "UNMUTE" : "MUTE"}</Text></Pressable>
                <Pressable onPress={() => setCallRecording(v => !v)} style={[styles.callAction, callRecording && styles.callActionOn]}><Text style={styles.callActionGlyph}>●</Text><Text style={styles.callActionText}>{callRecording ? "STOP" : "RECORD"}</Text></Pressable>
                <Pressable onPress={() => setCallSilenced(v => !v)} style={[styles.callAction, callSilenced && styles.callActionOn]}><Text style={styles.callActionGlyph}>◌</Text><Text style={styles.callActionText}>SILENCE</Text></Pressable>
              </View>
            </View>}
            {!callActive && <Pressable accessibilityRole="button" accessibilityLabel="Activate Lucy call" onPress={() => setCallActive(true)} style={styles.lucyIdle}>
              <OctopusMark /><Text style={styles.lucyCallCaption}>TAP LUCY</Text>
            </Pressable>}
            <View style={styles.chatComposer}>
              <TextInput accessibilityLabel="Write a message" value={chatDraft} onChangeText={setChatDraft} maxLength={4000} placeholder="Message Lucy…" placeholderTextColor="#879398" style={styles.chatInput} multiline textAlignVertical="center" />
              <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!chatDraft.trim()} onPress={sendMessage} style={[styles.sendButton, !chatDraft.trim() && styles.sendButtonDisabled]}><Text style={styles.sendText}>↑</Text></Pressable>
            </View>
          </View>
      </View> : <ScrollView key={tab} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {tab === "Ecosystem" && <>
            <View style={styles.hero}>
              <Text style={styles.heroKicker}>THE LIVING ATLAS</Text>
              <Text style={styles.heroTitle}>Explore the shape{"\n"}of what connects.</Text>
              <Text style={styles.heroSub}>A navigable universe of ideas. Follow a thread, unfold a region, and discover what sits beneath it.</Text>
              <View style={styles.timeLine}>
                <Text style={styles.timeLabel}>{palette.greeting.toUpperCase()}</Text>
                <Text style={styles.timeNote}>{palette.note}</Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeading}>
                <View><SectionLabel>Fractal field</SectionLabel><Text style={styles.sectionTitle}>The ecosystem</Text></View>
                <View style={styles.depthControl}>
                  <Text style={styles.depthLabel}>MAP DEPTH</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Decrease map depth" accessibilityState={{ disabled: depth === 1 }} disabled={depth === 1} onPress={() => setDepth(value => Math.max(1, value - 1))} hitSlop={8} style={[styles.depthButton, depth === 1 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>−</Text></Pressable>
                  <Text style={styles.depthValue}>{depth}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Increase map depth" accessibilityState={{ disabled: depth === 2 }} disabled={depth === 2} onPress={() => setDepth(value => Math.min(2, value + 1))} hitSlop={8} style={[styles.depthButton, depth === 2 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>+</Text></Pressable>
                </View>
              </View>
              <Text style={styles.mapIntro}>Choose a region, then select a node to follow its actual connections.</Text>
              <EcosystemMap region={region} rootLabel={selectedConcept?.label ?? region.label} children={selectedConcept?.children ?? region.concepts} depth={depth} onSelect={id => chooseConcept(id)} />
              <View style={styles.regionTabs} accessibilityRole="tablist">
                {REGIONS.map(item => (
                  <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={`Show ${item.label} region`} accessibilityState={{ selected: regionId === item.id }} onPress={() => chooseRegion(item.id)} style={[styles.regionTab, regionId === item.id && styles.regionTabSelected]}>
                    <View style={[styles.regionDot, { backgroundColor: item.color }]} />
                    <Text numberOfLines={1} style={[styles.regionTabText, regionId === item.id && styles.regionTabTextSelected]}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.legendRow}><View style={[styles.legendDot, { backgroundColor: region.color }]} /><Text style={styles.legendText}>Relationship map · {depth} visible concept levels</Text></View>
            </View>

            <View style={styles.detailCard}>
              <View style={styles.detailTop}>
                <View style={{ flex: 1 }}>
                  <SectionLabel>{selectedConcept ? "Selected concept" : "Selected region"}</SectionLabel>
                  <Text style={styles.detailTitle}>{selectedConcept?.label ?? region.label}</Text>
                </View>
                {conceptId && <Pressable accessibilityRole="button" accessibilityLabel="Go up one concept level" hitSlop={6} onPress={goUp} style={styles.backButton}><Text style={styles.backButtonText}>↑ Up one level</Text></Pressable>}
              </View>
              <Text style={styles.detailSubtitle}>{selectedConcept ? selectedConcept.description : region.subtitle}</Text>
              {selectedConcept && <View style={styles.breadcrumbs}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Return to ${region.label}`} onPress={() => setConceptId(null)}><Text style={styles.breadcrumbText}>{region.label}</Text></Pressable>
                {selectedTrail.map((item, index) => (
                  <React.Fragment key={item.id}>
                    <Text style={styles.breadcrumbSeparator}>›</Text>
                    {index === selectedTrail.length - 1
                      ? <Text numberOfLines={1} style={styles.breadcrumbCurrent}>{item.label}</Text>
                      : <Pressable accessibilityRole="button" accessibilityLabel={`Go to ${item.label}`} onPress={() => setConceptId(item.id)}><Text style={styles.breadcrumbText}>{item.label}</Text></Pressable>}
                  </React.Fragment>
                ))}
              </View>}
              {!selectedConcept && <Text style={styles.detailBody}>{region.description}</Text>}
              <View style={styles.branchHeader}>
                <Text style={styles.branchHeading}>{selectedConcept ? "SUB-BRANCHES" : "OPEN A BRANCH"}</Text>
                <Text style={styles.branchCount}>{(selectedConcept?.children ?? region.concepts).length} PATHS</Text>
              </View>
              <View style={styles.branchWrap}>
                {(selectedConcept?.children ?? region.concepts).map(child => (
                  <ActionPill key={child.id} label={child.label} onPress={() => chooseConcept(child.id)} active={child.id === conceptId} />
                ))}
              </View>
              {selectedConcept && selectedConcept.children.length === 0 && <Text style={styles.leafNote}>This is a leaf in the current map. Use “Up one level” to continue exploring.</Text>}
              <View style={styles.connectionArea}>
                <Text style={styles.branchHeading}>CONNECTED REGIONS</Text>
                <View style={styles.branchWrap}>
                  {region.connections.map(id => {
                    const connected = REGIONS.find(item => item.id === id)!;
                    return <ActionPill key={id} label={connected.label} onPress={() => chooseRegion(id)} />;
                  })}
                </View>
              </View>
            </View>

            <View style={styles.searchCard}>
              <SectionLabel>Find a thread</SectionLabel>
              <View style={styles.searchRow}>
                <Text style={styles.searchGlyph}>⌕</Text>
                <TextInput accessibilityLabel="Search concepts across the atlas" value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} placeholder="Search concepts across the atlas…" placeholderTextColor="#89959C" style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} />
                {!!search && <Pressable accessibilityRole="button" accessibilityLabel="Clear atlas search" hitSlop={8} onPress={() => setSearch("")} style={styles.clearSearch}><Text style={styles.clearSearchText}>×</Text></Pressable>}
              </View>
              {search.trim().length > 0 && <View style={styles.results}>
                {results.length > 0 && <Text style={styles.resultSummary}>Showing {results.length} of {matchingConcepts.length} matches</Text>}
                {results.length === 0 ? <Text style={styles.noResults}>No matching concepts found across the atlas.</Text> : results.map(result => {
                  const parentRegion = REGIONS.find(item => item.id === result.regionId)!;
                  return <Pressable key={result.id} accessibilityRole="button" accessibilityLabel={`Open ${result.label} in ${parentRegion.label}`} onPress={() => chooseConcept(result.id, result.regionId)} style={styles.resultRow}>
                    <View style={[styles.resultMark, { backgroundColor: parentRegion.color }]} />
                    <View style={{ flex: 1 }}><Text style={styles.resultTitle}>{result.label}</Text><Text numberOfLines={2} style={styles.resultMeta}>{parentRegion.label} · {result.description}</Text></View>
                    <Text style={styles.arrow}>↗</Text>
                  </Pressable>;
                })}
              </View>}
            </View>
          </>}

          {tab === "Chat" && <View style={styles.chatLayout}>
            <ScrollView style={styles.chatMessages} contentContainerStyle={styles.chatMessagesContent} keyboardShouldPersistTaps="handled">
              {messages.length === 0 && <Text style={styles.chatQuiet}>YOUR SPACE</Text>}
              {messages.map(message => <View key={message.id} style={styles.messageWrap}><Text style={styles.messageTime}>{message.time}</Text><View style={styles.messageBubble}><Text style={styles.messageText}>{message.text}</Text></View></View>)}
            </ScrollView>
            {callActive && <View style={styles.callStage}>
              <View style={styles.callRail}>
                <Pressable onPress={() => toggleCamera(true)} style={styles.callAction}><Text style={styles.callActionGlyph}>◉</Text><Text style={styles.callActionText}>FRONT</Text></Pressable>
                <Pressable onPress={() => toggleCamera(true)} style={styles.callAction}><Text style={styles.callActionGlyph}>◎</Text><Text style={styles.callActionText}>BACK</Text></Pressable>
                <Pressable disabled style={[styles.callAction, styles.callDisabled]}><Text style={styles.callActionGlyph}>▣</Text><Text style={styles.callActionText}>SHARE</Text></Pressable>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="End Lucy call" onPress={() => setCallActive(false)} style={styles.lucyCall}>
                <OctopusMark />
                <Text style={styles.lucyCallCaption}>LUCY · TAP TO END</Text>
              </Pressable>
              <View style={styles.callRail}>
                <Pressable onPress={() => setCallMuted(v => !v)} style={[styles.callAction, callMuted && styles.callActionOn]}><Text style={styles.callActionGlyph}>⌁</Text><Text style={styles.callActionText}>{callMuted ? "UNMUTE" : "MUTE"}</Text></Pressable>
                <Pressable onPress={() => setCallRecording(v => !v)} style={[styles.callAction, callRecording && styles.callActionOn]}><Text style={styles.callActionGlyph}>●</Text><Text style={styles.callActionText}>{callRecording ? "STOP" : "RECORD"}</Text></Pressable>
                <Pressable onPress={() => setCallSilenced(v => !v)} style={[styles.callAction, callSilenced && styles.callActionOn]}><Text style={styles.callActionGlyph}>◌</Text><Text style={styles.callActionText}>SILENCE</Text></Pressable>
              </View>
            </View>}
            {!callActive && <Pressable accessibilityRole="button" accessibilityLabel="Activate Lucy call" onPress={() => setCallActive(true)} style={styles.lucyIdle}>
              <OctopusMark /><Text style={styles.lucyCallCaption}>TAP LUCY</Text>
            </Pressable>}
            <View style={styles.chatComposer}>
              <TextInput accessibilityLabel="Write a message" value={chatDraft} onChangeText={setChatDraft} maxLength={4000} placeholder="Message Lucy…" placeholderTextColor="#879398" style={styles.chatInput} multiline textAlignVertical="center" />
              <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!chatDraft.trim()} onPress={sendMessage} style={[styles.sendButton, !chatDraft.trim() && styles.sendButtonDisabled]}><Text style={styles.sendText}>↑</Text></Pressable>
            </View>
          </View>}

          {tab === "Presence" && <View style={styles.panel}>
            <SectionLabel>Presence / inputs</SectionLabel>
            <Text style={styles.heroTitle}>Here, without{"\n"}interrupting.</Text>
            <Text style={styles.heroSub}>Presence is silent by default. Each input is independent and stays off until you choose it.</Text>
            <View style={styles.presenceVisual}>
              <Pressable accessibilityRole="button" accessibilityLabel={presenceActive ? "Deactivate local presence preview" : "Activate local presence preview"} accessibilityState={{ selected: presenceActive }} onPress={() => setPresenceActive(value => !value)} style={[styles.presenceRing, presenceActive && styles.presenceRingActive]}>
                <View style={[styles.presenceCore, presenceActive && styles.presenceCoreActive]}><Text style={styles.presenceGlyph}>L</Text></View>
              </Pressable>
              <Text style={styles.presenceCaption}>{presenceActive ? "PRESENCE PREVIEW ACTIVE" : "TAP LUCY TO ACTIVATE"}</Text>
            </View>
            <View style={styles.settingsCard}>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Microphone</Text></View><Switch accessibilityLabel="Live microphone input" accessibilityHint="Requests iPhone microphone permission and starts local audio recording. Nothing is transmitted." value={mic} onValueChange={toggleMicrophone} trackColor={{ false: "#C7D0D4", true: "#9B6875" }} /></View>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Camera</Text></View><Switch accessibilityLabel="Live camera preview" accessibilityHint="Requests iPhone camera permission and shows a local preview." value={camera} onValueChange={toggleCamera} trackColor={{ false: "#C7D0D4", true: "#9B6875" }} /></View>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Screen sharing</Text><Text style={styles.settingSub}>Native iOS broadcast extension required</Text></View><Switch accessibilityLabel="Screen sharing unavailable in this build" accessibilityState={{ disabled: true }} disabled value={false} trackColor={{ false: "#C7D0D4", true: "#8197A5" }} /></View>
              <View style={[styles.settingRow, styles.settingLast]}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Silent presence</Text></View><Switch accessibilityLabel="Silent presence preference" accessibilityHint="This is a local interface preference only." value={silent} onValueChange={setSilent} trackColor={{ false: "#C7D0D4", true: "#8197A5" }} /></View>
            </View>
            {camera && <View style={styles.cameraPreview}><CameraView style={styles.cameraFeed} facing="front" /></View>}
            <View style={styles.privacyCard}><Text style={styles.privacyTitle}>{mic || camera ? "Device inputs active locally" : "Inputs remain off"}</Text><Text style={styles.detailBody}>Microphone audio is recorded locally on-device while enabled; camera shows a live local preview. Neither is sent to Lucy or a server. Turn each switch off to stop it. Screen sharing needs a native iOS broadcast extension and a development build.</Text></View>
          </View>}

          {tab === "Controls" && <View style={styles.panel}>
            <SectionLabel>Rooms / environment</SectionLabel>
            <Text style={styles.heroTitle}>The room{"\n"}around the mind.</Text>
            <Text style={styles.heroSub}>A modular map of Lucy's spaces. Each room is a distinct future capability, not a live connection.</Text>
            <View style={styles.roomIntro}><Text style={styles.roomIntroTitle}>THE SIX ROOMS</Text><Text style={styles.roomIntroSub}>Select a room to inspect its purpose.</Text></View>
            <View style={styles.roomsCard}>
              {ROOMS.map((room, index) => {
                const open = expandedRoom === room.id;
                return <View key={room.id} style={[styles.roomBlock, index === ROOMS.length - 1 && styles.roomBlockLast]}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${open ? "Collapse" : "Expand"} ${room.name} room details`} accessibilityHint="Shows the purpose of this standalone room placeholder." accessibilityState={{ expanded: open }} onPress={() => setExpandedRoom(open ? null : room.id)} style={styles.roomRow}>
                    <View style={[styles.roomMark, { backgroundColor: ["#A6A18F","#879C91","#9A9BAE","#A58E9B","#8197A5","#9AA6A8"][index] }]} />
                    <View style={styles.roomCopy}><Text style={styles.settingTitle}>{room.name}</Text><Text style={styles.settingSub}>{room.verbs}</Text></View>
                    <Text style={styles.roomChevron}>{open ? "−" : "+"}</Text>
                  </Pressable>
                  {open && <View style={styles.roomDetail}><Text style={styles.roomDescription}>{room.description}</Text><Text style={styles.roomState}>STANDALONE PLACEHOLDER · NOT CONNECTED</Text></View>}
                </View>;
              })}
            </View>
            <View style={styles.privacyCard}><Text style={styles.privacyTitle}>Independent by design</Text><Text style={styles.detailBody}>No runtime connection, network requests, analytics, advertising, or telemetry are included in this interface shell.</Text></View>
          </View>}

          <Text style={styles.footer}>LUCY LOOPED  ·  INTERFACE PREVIEW  ·  {Platform.OS.toUpperCase()}</Text>
        </ScrollView>}
      </KeyboardAvoidingView>

      {tab !== "Chat" && <View style={styles.bottomBar}><Text style={styles.bottomLabel}>L</Text><Text style={styles.bottomCaption}>A private space to explore.</Text><View style={styles.bottomIndicator} /></View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  ambientField: { ...StyleSheet.absoluteFillObject, overflow: "hidden" },
  fractalAtmosphere: { ...StyleSheet.absoluteFillObject, opacity: 1 },
  movingLight: { position: "absolute", top: "18%", left: "12%", width: 270, height: 190, borderRadius: 140, backgroundColor: "#FFF2DF", shadowColor: "#FFFFFF", shadowOpacity: 0.9, shadowRadius: 45, elevation: 4 },
  currentSpark: { position: "absolute", top: "13.2%", left: "13.8%", width: 8, height: 8, borderRadius: 4, backgroundColor: "#FFF7E8", shadowColor: "#FFF4D8", shadowOpacity: 1, shadowRadius: 12, elevation: 5 },
  currentSparkReverse: { top: "12.3%", left: "86.7%", backgroundColor: "#FFE3D0", shadowColor: "#FFC6A9" },
  ambient: { position: "absolute", top: -175, right: -130, width: 480, height: 480, borderRadius: 250, opacity: 0.52 },
  ambientOrb: { position: "absolute", width: 390, height: 390, borderRadius: 200, opacity: 0.42 },
  ambientOrbLeft: { top: 220, left: -255 },
  ambientOrbLower: { bottom: -245, right: -135, width: 500, height: 500, opacity: 0.42 },
  header: { paddingHorizontal: 22, paddingTop: 9, paddingBottom: 15, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { color: "#71808A", fontSize: 9, letterSpacing: 2.2, fontWeight: "700" },
  brand: { color: "#25313B", fontSize: 16, fontWeight: "500", marginTop: 5, letterSpacing: -0.3 },
  status: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.58)", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: "rgba(75,91,103,0.13)" },
  statusDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: "#8A9F92" },
  statusText: { color: "#64737C", fontSize: 8, letterSpacing: 1.1, fontWeight: "700" },
  tabs: { flexDirection: "row", marginHorizontal: 17, padding: 4, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.44)", borderWidth: 1, borderColor: "rgba(255,255,255,0.72)" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 12 },
  tabSelected: { backgroundColor: "rgba(255,255,255,0.91)", shadowColor: "#6B7A82", shadowOpacity: 0.08, shadowRadius: 8, elevation: 1 },
  tabText: { color: "#77858D", fontSize: 10, fontWeight: "600" },
  tabTextSelected: { color: "#25313B" },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 32 },
  hero: { paddingHorizontal: 5, paddingTop: 7, paddingBottom: 17 },
  heroKicker: { color: "#81919A", fontSize: 9, letterSpacing: 2.1, fontWeight: "700", marginBottom: 12 },
  heroTitle: { color: "#25313B", fontSize: 33, lineHeight: 38, letterSpacing: -1.25, fontWeight: "400", marginTop: 9 },
  heroSub: { color: "#687983", fontSize: 13, lineHeight: 20, marginTop: 12, maxWidth: 340 },
  timeLine: { marginTop: 17, borderLeftWidth: 1.5, borderLeftColor: "#9AABB4", paddingLeft: 11 },
  timeLabel: { color: "#6D7D86", fontSize: 8, letterSpacing: 1.6, fontWeight: "700" },
  timeNote: { color: "#819099", fontSize: 11, marginTop: 4 },
  card: { backgroundColor: "rgba(255,255,255,0.67)", borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.94)", padding: 15, shadowColor: "#687985", shadowOpacity: 0.07, shadowRadius: 18, elevation: 2 },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 7 },
  sectionEyebrow: { color: "#84939B", fontSize: 8, letterSpacing: 1.8, fontWeight: "700" },
  sectionTitle: { color: "#25313B", fontSize: 19, marginTop: 4, letterSpacing: -0.4 },
  mapIntro: { color: "#839099", fontSize: 10, lineHeight: 15, marginTop: 7, marginBottom: 4 },
  depthControl: { flexDirection: "row", alignItems: "center", gap: 7 },
  depthLabel: { color: "#8B989E", fontSize: 7, letterSpacing: 1.2, fontWeight: "700", marginRight: 2 },
  depthButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(226,232,235,0.8)", alignItems: "center", justifyContent: "center" },
  depthButtonText: { color: "#5C717D", fontSize: 16, lineHeight: 19 },
  depthButtonDisabled: { opacity: 0.35 },
  depthValue: { color: "#536A77", fontSize: 11, fontWeight: "700", minWidth: 9, textAlign: "center" },
  regionTabs: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  regionTab: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 12, borderWidth: 1, borderColor: "rgba(100,120,130,0.1)", backgroundColor: "rgba(255,255,255,0.32)" },
  regionTabSelected: { backgroundColor: "rgba(255,255,255,0.82)", borderColor: "rgba(100,120,130,0.22)" },
  regionDot: { width: 6, height: 6, borderRadius: 4 },
  regionTabText: { color: "#7D8B92", fontSize: 9 },
  regionTabTextSelected: { color: "#405966", fontWeight: "700" },
  legendRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingTop: 12, paddingBottom: 2 },
  legendDot: { width: 5, height: 5, borderRadius: 4 },
  legendText: { color: "#89969C", fontSize: 9 },
  detailCard: { marginTop: 12, backgroundColor: "rgba(255,255,255,0.54)", borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,0.8)", padding: 17 },
  detailTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  detailTitle: { color: "#25313B", fontSize: 21, letterSpacing: -0.5, marginTop: 7, fontWeight: "500" },
  detailSubtitle: { color: "#536B78", fontSize: 12, lineHeight: 18, marginTop: 7 },
  breadcrumbs: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 10 },
  breadcrumbText: { color: "#718894", fontSize: 9, textDecorationLine: "underline" },
  breadcrumbSeparator: { color: "#A0ACB1", fontSize: 10 },
  breadcrumbCurrent: { color: "#526A76", fontSize: 9, fontWeight: "600", maxWidth: 150 },
  detailBody: { color: "#71808A", fontSize: 11, lineHeight: 17, marginTop: 7 },
  backButton: { borderWidth: 1, borderColor: "rgba(100,120,130,0.18)", borderRadius: 14, paddingHorizontal: 9, paddingVertical: 7 },
  backButtonText: { color: "#637A86", fontSize: 9, fontWeight: "600" },
  branchHeader: { flexDirection: "row", justifyContent: "space-between", marginTop: 17, marginBottom: 9 },
  branchHeading: { color: "#87959C", fontSize: 8, letterSpacing: 1.4, fontWeight: "700" },
  branchCount: { color: "#A0AAAF", fontSize: 8, letterSpacing: 1 },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  pill: { borderRadius: 18, borderWidth: 1, borderColor: "rgba(110,130,142,0.18)", paddingHorizontal: 10, paddingVertical: 7, backgroundColor: "rgba(255,255,255,0.55)" },
  pillActive: { backgroundColor: "rgba(128,151,164,0.16)", borderColor: "rgba(110,130,142,0.3)" },
  pillText: { color: "#74838C", fontSize: 10 },
  pillTextActive: { color: "#4D6573", fontWeight: "600" },
  leafNote: { color: "#87959C", fontSize: 10, lineHeight: 15, marginTop: 11 },
  connectionArea: { borderTopWidth: 1, borderTopColor: "rgba(75,91,103,0.12)", marginTop: 17, paddingTop: 13 },
  searchCard: { marginTop: 12, padding: 15, backgroundColor: "rgba(255,255,255,0.49)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.76)" },
  searchRow: { flexDirection: "row", alignItems: "center", marginTop: 10, backgroundColor: "rgba(255,255,255,0.82)", borderRadius: 14, paddingHorizontal: 12, minHeight: 45, borderWidth: 1, borderColor: "rgba(110,130,142,0.13)" },
  searchGlyph: { color: "#81919A", fontSize: 22, marginRight: 8 },
  searchInput: { flex: 1, color: "#25313B", fontSize: 12, paddingVertical: 10 },
  clearSearch: { paddingHorizontal: 6, paddingVertical: 3 },
  clearSearchText: { color: "#81919A", fontSize: 20 },
  results: { marginTop: 7 },
  resultSummary: { color: "#82919A", fontSize: 9, paddingVertical: 7 },
  resultRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "rgba(75,91,103,0.09)" },
  resultMark: { width: 6, height: 28, borderRadius: 4 },
  resultTitle: { color: "#425965", fontSize: 11, fontWeight: "600" },
  resultMeta: { color: "#8A969D", fontSize: 9, lineHeight: 13, marginTop: 3 },
  noResults: { color: "#89969C", fontSize: 10, paddingVertical: 12 },
  arrow: { color: "#78909C", fontSize: 17 },

  chatPage: { flex: 1, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, backgroundColor: "rgba(210,226,218,0.10)" },
  chatIdentity: { alignItems: "center", justifyContent: "center", paddingTop: 1, paddingBottom: 3 },
  chatIdentityLabel: { color: "#788C91", fontSize: 7, letterSpacing: 3, fontWeight: "700" },
  chatIdentitySub: { color: "#8A999A", fontSize: 6, letterSpacing: 1.7, marginTop: -1 },
  chatLayout: { flex: 1, minHeight: 0 },
  chatMessages: { flex: 1 },
  chatMessagesContent: { flexGrow: 1, justifyContent: "flex-end", paddingVertical: 12 },
  chatQuiet: { color: "#879398", fontSize: 9, letterSpacing: 2, textAlign: "center", marginBottom: 18 },
  lucyIdle: { alignSelf: "center", alignItems: "center", justifyContent: "center", minWidth: 190, minHeight: 112, paddingHorizontal: 24, paddingVertical: 15, borderRadius: 60, backgroundColor: "rgba(238,246,242,0.22)", borderWidth: 1, borderColor: "rgba(255,255,255,0.55)", marginVertical: 12, shadowColor: "#365F60", shadowOpacity: 0.2, shadowRadius: 30, elevation: 3 },
  octopusMark: { width: 190, height: 108, alignItems: "center", justifyContent: "center" },
  lucyCallCaption: { color: "#65777D", fontSize: 8, letterSpacing: 1.8, fontWeight: "700", marginTop: 2 },
  callStage: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, gap: 3, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(105,124,130,0.16)", backgroundColor: "rgba(255,255,255,0.24)" },
  callRail: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 4 },
  callAction: { alignItems: "center", justifyContent: "center", width: 48, minHeight: 50, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.62)", borderWidth: 1, borderColor: "rgba(255,255,255,0.9)" },
  callActionOn: { backgroundColor: "rgba(143,103,111,0.14)", borderColor: "rgba(143,103,111,0.35)" },
  callDisabled: { opacity: 0.42 },
  callActionGlyph: { color: "#667A80", fontSize: 19 },
  callActionText: { color: "#66777D", fontSize: 6, letterSpacing: 0.35, marginTop: 4, fontWeight: "700" },
  lucyCall: { alignItems: "center", justifyContent: "center", width: 86, height: 96, borderRadius: 48, backgroundColor: "rgba(255,255,255,0.66)", borderWidth: 1, borderColor: "#FFFFFF" },
  panel: { paddingTop: 8 },
  chatTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  avatarButton: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatarPlaceholder: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#D8DDE0", borderWidth: 1, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#667984", shadowOpacity: 0.16, shadowRadius: 10, elevation: 2 },
  avatarLetter: { color: "#76545C", fontSize: 22, fontWeight: "300" },
  avatarName: { color: "#25313B", fontSize: 14, fontWeight: "600" },
  avatarStatus: { color: "#89969C", fontSize: 7, letterSpacing: 1, marginTop: 3 },
  callButton: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 10, backgroundColor: "rgba(128,151,164,0.18)", borderWidth: 1, borderColor: "rgba(110,130,142,0.22)" },
  callButtonGlyph: { color: "#536F7C", fontSize: 15 },
  callButtonText: { color: "#536F7C", fontSize: 10, fontWeight: "600" },
  localNotice: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 16, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.55)" },
  localNoticeDot: { width: 5, height: 5, borderRadius: 4, backgroundColor: "#91A596" },
  localNoticeText: { color: "#73848D", fontSize: 7, letterSpacing: 1.1, fontWeight: "700" },
  chatWindow: { minHeight: 250, marginTop: 17, marginBottom: 10, padding: 14, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.52)", borderWidth: 1, borderColor: "rgba(255,255,255,0.84)" },
  chatWindowEmpty: { justifyContent: "center" },
  emptyState: { alignItems: "center", padding: 18 },
  emptyGlyph: { fontSize: 34, color: "#94A5AD", marginBottom: 7 },
  messageWrap: { alignItems: "flex-end", marginVertical: 5 },
  messageTime: { color: "#9AA5AA", fontSize: 8, marginBottom: 4, marginRight: 4 },
  messageBubble: { maxWidth: "88%", backgroundColor: "rgba(128,151,164,0.18)", paddingHorizontal: 13, paddingVertical: 10, borderRadius: 16 },
  messageText: { color: "#25313B", fontSize: 13, lineHeight: 19 },
  chatComposer: { flexDirection: "row", alignItems: "flex-end", backgroundColor: "rgba(255,255,255,0.78)", borderRadius: 17, padding: 7, borderWidth: 1, borderColor: "rgba(110,130,142,0.14)" },
  chatInput: { flex: 1, color: "#25313B", fontSize: 12, minHeight: 38, maxHeight: 110, paddingHorizontal: 8, paddingTop: 9, paddingBottom: 8 },
  sendButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#718B9A", alignItems: "center", justifyContent: "center", marginLeft: 7 },
  sendButtonDisabled: { opacity: 0.45 },
  sendText: { color: "#FFFFFF", fontSize: 19, fontWeight: "600", marginTop: -2 },
  footnote: { color: "#89969C", fontSize: 9, lineHeight: 15, marginTop: 12 },
  presenceVisual: { height: 190, alignItems: "center", justifyContent: "center" },
  presenceRing: { width: 138, height: 138, borderRadius: 70, borderWidth: 1, borderColor: "rgba(255,255,255,0.85)", backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  presenceRingActive: { borderColor: "rgba(145,75,91,0.62)", backgroundColor: "rgba(145,75,91,0.08)" },
  presenceCore: { width: 104, height: 104, borderRadius: 54, backgroundColor: "rgba(255,255,255,0.72)", borderWidth: 1, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", shadowColor: "#7B8E98", shadowOpacity: 0.15, shadowRadius: 24, elevation: 2 },
  presenceCoreActive: { borderColor: "#A66C78", backgroundColor: "rgba(255,255,255,0.94)" },
  presenceGlyph: { color: "#8196A1", fontSize: 36, fontWeight: "300" },
  presenceCaption: { color: "#82919A", fontSize: 7, letterSpacing: 1.8, marginTop: 10 },
  settingsCard: { backgroundColor: "rgba(255,255,255,0.52)", borderRadius: 20, paddingHorizontal: 15, borderWidth: 1, borderColor: "rgba(255,255,255,0.82)" },
  settingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "rgba(75,91,103,0.11)" },
  settingLast: { borderBottomWidth: 0 },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { color: "#25313B", fontSize: 12, fontWeight: "500" },
  settingSub: { color: "#87949B", fontSize: 9, lineHeight: 14, marginTop: 4 },
  privacyCard: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.52)", borderWidth: 1, borderColor: "rgba(255,255,255,0.76)" },
  privacyTitle: { color: "#405965", fontSize: 12, fontWeight: "600" },
  roomIntro: { marginTop: 23, marginBottom: 9, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  roomIntroTitle: { color: "#819099", fontSize: 8, letterSpacing: 1.5, fontWeight: "700" },
  roomIntroSub: { color: "#9AA5AA", fontSize: 9 },
  roomsCard: { paddingHorizontal: 15, backgroundColor: "rgba(255,255,255,0.54)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.83)" },
  roomBlock: { borderBottomWidth: 1, borderBottomColor: "rgba(75,91,103,0.11)" },
  roomBlockLast: { borderBottomWidth: 0 },
  roomRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: 12 },
  roomMark: { width: 7, height: 35, borderRadius: 5, opacity: 0.85 },
  roomCopy: { flex: 1 },
  roomChevron: { color: "#78909C", fontSize: 19, paddingHorizontal: 5 },
  roomDetail: { paddingLeft: 19, paddingRight: 8, paddingBottom: 14 },
  roomDescription: { color: "#71808A", fontSize: 10, lineHeight: 16 },
  roomState: { color: "#9AA5AA", fontSize: 7, letterSpacing: 1.1, marginTop: 9 },
  footer: { color: "#98A3A8", fontSize: 8, letterSpacing: 1.3, textAlign: "center", marginTop: 24, marginBottom: 7 },
  bottomBar: { height: 43, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "rgba(100,120,130,0.12)", backgroundColor: "rgba(255,255,255,0.25)" },
  bottomLabel: { color: "#748A96", fontSize: 16, fontWeight: "300" },
  bottomCaption: { color: "#8A969D", fontSize: 9, marginLeft: 9, letterSpacing: 0.4, flex: 1 },
  bottomIndicator: { width: 34, height: 3, borderRadius: 3, backgroundColor: "rgba(116,138,150,0.38)" },
});

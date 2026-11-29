import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo, Animated, Easing, Pressable, SafeAreaView, StyleSheet, View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { SurfaceText as Text } from "./src/components/SurfaceText";
import { SkyBackdrop } from "./src/components/SkyBackdrop";
import { LucyBubble } from "./src/components/LucyBubble";
import { GlassPanel } from "./src/components/Glass";
import { Icon } from "./src/components/primitives";
import { EcosystemPage } from "./src/pages/EcosystemPage";
import { ChatPage } from "./src/pages/ChatPage";
import { PresencePage } from "./src/pages/PresencePage";
import { ControlsPage } from "./src/pages/ControlsPage";
import { useConversations } from "./src/data/conversations";
import { useSpeech } from "./src/hooks/useSpeech";
import { FontReadyContext, ink, radius } from "./src/theme";
import type { LucyMood } from "./src/types";

type Tab = "Ecosystem" | "Chat" | "Presence" | "Controls";

const TAB_ICONS: Record<Tab, string> = {
  Ecosystem: "M10 3 L4 8 L6 15 L14 15 L16 8 Z M10 3 V10 M4 8 L10 10 L16 8 M6 15 L10 10 L14 15",
  Chat: "M3 4.5 A2.5 2.5 0 0 1 5.5 2 H14.5 A2.5 2.5 0 0 1 17 4.5 V12 A2.5 2.5 0 0 1 14.5 14.5 H9 L4.5 18 V14.5 A2.5 2.5 0 0 1 3 12 Z",
  Presence: "M10 11.2 A3.4 3.4 0 1 0 10 4.4 A3.4 3.4 0 0 0 10 11.2 Z M3.8 17.4 C5 14.6 7.3 13.4 10 13.4 C12.7 13.4 15 14.6 16.2 17.4",
  Controls: "M3 5 H17 M3 10 H17 M3 15 H17 M7 3 V7 M13 8 V12 M8 13 V17",
};
const TABS: Tab[] = ["Ecosystem", "Chat", "Presence", "Controls"];

/**
 * The shell. The living sky — blue in the morning, orange in the
 * afternoon, black storm at night, chosen by the device's local
 * hour — and over it: a slim header on Chat alone, the page, and
 * a floating dock of true glass, frosted and translucent, the
 * sky's light showing through it blurred. Ecosystem opens on its
 * own masthead instead of the header, Presence on its own hero —
 * Lucy big and centered with her sense lights beside her — and
 * Controls carries no Lucy at all: its room boxes pack to the top
 * and its foot holds the two master switches, Pause and the kill
 * switch, wired to this shell's live state. The header carries
 * Lucy alone, centered — no wordmark anywhere at the top of any
 * screen (v25, her word: "Get rid of where it says Lucy on this
 * screen. Center her too"). Every Lucy in the app does
 * one thing when tapped: they start a call. One tap, no popover,
 * no menu — the call is live and its control stack is up in the
 * Chat rail.
 *
 * The app makes no network calls. Everything it sees or does stays
 * on this device, destined for Lucy for processing, connected only
 * on her word.
 */
export default function App() {
  const [fontsLoaded] = useFonts({
    // The Grotesk Tech faces (v30 — see theme.ts), each registered
    // under the clear key its role constant names: Space Grotesk
    // 700 for headers, Space Grotesk 500 for sub-headers, Inter 400
    // for body plus Inter 500 for body emphasis. The v28 novelty
    // faces are out entirely: nothing references them.
    "SpaceGrotesk-Bold": require("./assets/fonts/SpaceGrotesk-700.ttf"),
    "SpaceGrotesk-Medium": require("./assets/fonts/SpaceGrotesk-500.ttf"),
    "Inter-Regular": require("./assets/fonts/Inter-400.ttf"),
    "Inter-Medium": require("./assets/fonts/Inter-500.ttf"),
  });
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [callActive, setCallActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [killed, setKilled] = useState(false);
  const [silentPresence, setSilentPresence] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const chat = useConversations();
  const speech = useSpeech();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(enabled => { if (mounted) setReducedMotion(enabled); });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReducedMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1250, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(pulse, { toValue: 0, duration: 1250, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  /**
   * THE MASTER SWITCHES (v25, Controls page) — the founding
   * controls, Pause and Stop, as this shell's real master state.
   * - PAUSE: everything live suspends — speech stops mid-word,
   *   senses stop, no call can start — and flipping it back
   *   resumes the house exactly as it was.
   * - KILL: the STOP of the house. Speech silenced mid-word, any
   *   live call ended, presence deactivated, recording and
   *   cameras off, the face stilled — the loop parks on her still
   *   and every animation in the house freezes, because a halted
   *   house does not keep moving behind her back. It LATCHES:
   *   nothing in the app can lift it; only her hand flipping the
   *   switch back reverses it.
   *
   * TRUE STATE, the founding three words — Requested · Observed ·
   * Failed: a switch shows what her hand asked, and the status
   * under it reports what the house OBSERVED. The pages report
   * their real sense states up to the shell; the kill reads
   * "Stopped" only when every report agrees that nothing is live.
   * Anything still live after the grace of the throw is named as
   * a failure under the switch — never smoothed over.
   */
  const halted = paused || killed;
  const [presenceReport, setPresenceReport] = useState({ mic: false, front: false, back: false, presenceOn: false });
  const [chatReport, setChatReport] = useState({ camera: false, recording: false });
  const [killThrownAt, setKillThrownAt] = useState(0);
  const [pauseThrownAt, setPauseThrownAt] = useState(0);
  const [, setStatusTick] = useState(0);
  useEffect(() => {
    if (!killed && !paused) return;
    const timer = setInterval(() => setStatusTick(value => value + 1), 300);
    return () => clearInterval(timer);
  }, [killed, paused]);

  const sensesLive: string[] = [
    ...(presenceReport.mic ? ["Microphone"] : []),
    ...(presenceReport.front ? ["Front camera"] : []),
    ...(presenceReport.back ? ["Back camera"] : []),
    ...(chatReport.camera ? ["Call camera"] : []),
    ...(chatReport.recording ? ["Recording"] : []),
    ...(speech.speaking ? ["Speech"] : []),
  ];
  // A pause suspends activity but neither ends a call nor
  // deactivates presence; the kill answers for those too.
  const killLive: string[] = [
    ...sensesLive,
    ...(presenceReport.presenceOn ? ["Presence"] : []),
    ...(callActive ? ["Call"] : []),
  ];
  const masterStatus = (thrown: boolean, thrownAt: number, live: string[]) => {
    if (!thrown) return { state: "off" as const, failures: [] as string[] };
    if (live.length === 0) return { state: "stopped" as const, failures: [] as string[] };
    if (Date.now() - thrownAt < 1500) return { state: "stopping" as const, failures: [] as string[] };
    return { state: "failed" as const, failures: live };
  };
  const killStatus = masterStatus(killed, killThrownAt, killLive);
  const pauseStatus = masterStatus(paused, pauseThrownAt, sensesLive);

  const applyPause = (next: boolean) => {
    setPaused(next);
    if (next) { setPauseThrownAt(Date.now()); speech.stop(); }
  };
  const applyKill = (next: boolean) => {
    setKilled(next);
    if (next) {
      setKillThrownAt(Date.now());
      speech.stop();
      setCallActive(false);
    }
  };

  // While the house is halted, every motion in it is stilled: the
  // face parks on her still, the mirror's sweep parks, the atlas
  // freezes. The device's own reduced-motion setting flows through
  // the same channel.
  const stilled = reducedMotion || halted;
  const mood: LucyMood = { speaking: speech.speaking, boundary: speech.boundary, reducedMotion: stilled };

  /** Tapping Lucy anywhere starts the call. Immediately — unless
   *  the house is paused or killed, when nothing starts. */
  const startCall = () => {
    if (halted) return;
    setTab("Chat");
    setCallActive(true);
  };
  const endCall = () => setCallActive(false);

  const headerHeight = viewport.height > 0 ? Math.round(viewport.height * 0.09) : 72;

  return (
    <FontReadyContext.Provider value={fontsLoaded}>
      <SafeAreaView
        style={styles.root}
        onLayout={event => {
          const { width, height } = event.nativeEvent.layout;
          setViewport(previous => (previous.width === width && previous.height === height ? previous : { width, height }));
        }}
      >
        <StatusBar style="light" />
        <SkyBackdrop reducedMotion={stilled} />
        {tab === "Chat" && (
          <View style={[styles.header, { height: headerHeight }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Call Lucy"
              onPress={startCall}
              style={({ pressed }) => [styles.headerBubble, pressed && styles.pressed]}
            >
              <LucyBubble pulse={pulse} {...mood} />
            </Pressable>
          </View>
        )}
        <View style={styles.body}>
          {tab === "Ecosystem" && <EcosystemPage mood={mood} pulse={pulse} onCallLucy={startCall} />}
          {tab === "Chat" && (
            <ChatPage
              chat={chat}
              mood={mood}
              pulse={pulse}
              speak={halted ? () => {} : speech.speak}
              stopSpeech={speech.stop}
              callActive={callActive}
              halted={halted}
              onReport={setChatReport}
              onStartCall={startCall}
              onEndCall={endCall}
            />
          )}
          {tab === "Presence" && (
            <PresencePage
              silentPresence={silentPresence}
              setSilentPresence={setSilentPresence}
              systemSpeak={halted ? () => {} : speech.speakSystem}
              mood={mood}
              pulse={pulse}
              onCallLucy={startCall}
              halted={halted}
              killed={killed}
              onReport={setPresenceReport}
            />
          )}
          {tab === "Controls" && (
            <ControlsPage
              paused={paused}
              killed={killed}
              onPauseChange={applyPause}
              onKillChange={applyKill}
              pauseStatus={pauseStatus}
              killStatus={killStatus}
            />
          )}
        </View>
        <GlassPanel radius={radius.xl} intensity={55} style={styles.dock} contentStyle={styles.dockContent}>
          {TABS.map(name => {
            const selected = tab === name;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setTab(name)}
                style={({ pressed }) => [styles.tab, selected && styles.tabSelected, pressed && styles.pressed]}
              >
                <Icon d={TAB_ICONS[name]} size={23} color={selected ? ink.accent : "#D8DCE2"} />
                <Text subhead style={[styles.tabLabel, selected && styles.tabLabelSelected]}>{name}</Text>
              </Pressable>
            );
          })}
        </GlassPanel>
      </SafeAreaView>
    </FontReadyContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#040405" },
  // The slim unified header: 9% of the viewport, Lucy alone and
  // centered — the page's only Lucy, and the whole bubble is the
  // call button.
  header: {
    width: "100%", maxWidth: 680, alignSelf: "center",
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingHorizontal: 17,
  },
  headerBubble: { height: "96%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  body: { flex: 1 },
  dock: { position: "absolute", left: 12, right: 12, bottom: 10, maxWidth: 640, alignSelf: "center" },
  dockContent: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 7, paddingHorizontal: 6 },
  tab: { alignItems: "center", justifyContent: "center", gap: 3, minWidth: 66, minHeight: 50, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.md },
  tabSelected: { backgroundColor: "rgba(255,255,255,0.085)" },
  tabLabel: { color: "#D8DCE2", fontSize: 12, lineHeight: 15, fontWeight: "600" },
  tabLabelSelected: { color: ink.accent },
  pressed: { opacity: 0.72 },
});

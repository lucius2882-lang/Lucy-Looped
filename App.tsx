import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo, Animated, Easing, Pressable, SafeAreaView, StyleSheet, View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  PlayfairDisplay_500Medium,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_800ExtraBold,
  PlayfairDisplay_900Black,
  useFonts,
} from "@expo-google-fonts/playfair-display";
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
import { FontReadyContext, ink } from "./src/theme";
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
 * hour — and over it: one slim header on every page but Ecosystem
 * (which opens on its own masthead instead), the page, and a
 * floating dock of true glass, frosted and translucent, the sky's
 * light showing through it blurred. The header's Lucy and every
 * other Lucy in the app do one thing when tapped: they start a
 * call. One tap, no popover, no menu — the call is live and its
 * control stack is up in the Chat rail.
 *
 * The app makes no network calls. Everything it sees or does stays
 * on this device, destined for Lucy for processing, connected only
 * on her word.
 */
export default function App() {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_500Medium,
    PlayfairDisplay_700Bold,
    PlayfairDisplay_800ExtraBold,
    PlayfairDisplay_900Black,
  });
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [callActive, setCallActive] = useState(false);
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

  const mood: LucyMood = { speaking: speech.speaking, boundary: speech.boundary, reducedMotion };

  /** Tapping Lucy anywhere starts the call. Immediately. */
  const startCall = () => {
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
        <SkyBackdrop reducedMotion={reducedMotion} />
        {tab !== "Ecosystem" && (
          <View style={[styles.header, { height: headerHeight }]}>
            <Text accessibilityRole="header" style={styles.wordmark}>LUCY</Text>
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
              speak={speech.speak}
              stopSpeech={speech.stop}
              callActive={callActive}
              onStartCall={startCall}
              onEndCall={endCall}
            />
          )}
          {tab === "Presence" && (
            <PresencePage silentPresence={silentPresence} setSilentPresence={setSilentPresence} systemSpeak={speech.speakSystem} />
          )}
          {tab === "Controls" && <ControlsPage />}
        </View>
        <GlassPanel radius={26} intensity={55} style={styles.dock} contentStyle={styles.dockContent}>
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
                <Text serif style={[styles.tabLabel, selected && styles.tabLabelSelected]}>{name}</Text>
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
  // The slim unified header: 9% of the viewport, wordmark left in
  // recessed Playfair, her bubble right — the page's only Lucy.
  header: {
    width: "100%", maxWidth: 680, alignSelf: "center",
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 17,
  },
  wordmark: { color: ink.display, fontWeight: "900", fontSize: 44, letterSpacing: 5 },
  headerBubble: { height: "96%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  body: { flex: 1 },
  dock: { position: "absolute", left: 12, right: 12, bottom: 10, maxWidth: 640, alignSelf: "center" },
  dockContent: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 7, paddingHorizontal: 6 },
  tab: { alignItems: "center", justifyContent: "center", gap: 3, minWidth: 66, minHeight: 50, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 19 },
  tabSelected: { backgroundColor: "rgba(255,255,255,0.085)" },
  tabLabel: { color: "#D8DCE2", fontSize: 12, lineHeight: 15, fontWeight: "600" },
  tabLabelSelected: { color: ink.accent },
  pressed: { opacity: 0.72 },
});

import React, { useEffect, useRef, useState } from "react";
import { Animated, AppState, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useFonts } from "expo-font";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Inter_200ExtraLight } from "@expo-google-fonts/inter/200ExtraLight";
import { Inter_300Light } from "@expo-google-fonts/inter/300Light";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { JetBrainsMono_400Regular } from "@expo-google-fonts/jetbrains-mono/400Regular";
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono/500Medium";

import { C, CRITICAL, F, GUTTER, moodAt, R, type Mood } from "./src/theme/tokens";
import { Atmosphere, PRESENCE_WORD, useReducedMotion } from "./src/ui/atmosphere";
import { Lucy, LucyFace, PRESENCE_TINT } from "./src/ui/lucy";
import { HoldButton, Icon, PrimaryButton, Pulse, SecondaryButton, Sheet, T, Tap, haptic, type Glyph } from "./src/ui/kit";
import { HouseProvider, presenceOf, useHouse } from "./src/link/house";
import { Her } from "./src/screens/Her";
import { Talk } from "./src/screens/Talk";
import { Mind } from "./src/screens/Mind";
import { Mother, Override } from "./src/screens/Mother";
import { House } from "./src/screens/House";

type Tab = "Her" | "Talk" | "Mind" | "Mother" | "House";
const TABS: Array<{ id: Tab; g: Glyph; hint: string }> = [
  { id: "Her", g: { m: "flower-tulip-outline" }, hint: "Her day, her night, and what waits for your word" },
  { id: "Talk", g: { f: "message-circle" }, hint: "Talk with her, draft with her, or call her" },
  { id: "Mind", g: { m: "pine-tree" }, hint: "Her tree, her fractal and the living atlas" },
  { id: "Mother", g: { m: "crown-outline" }, hint: "Yours alone: the Override, her charter and her records" },
  { id: "House", g: { m: "home-variant-outline" }, hint: "Her controls, your corpus, your rules, your keys" },
];
const BAR = 64;

export default function App() {
  const [loaded] = useFonts({
    Inter_200ExtraLight, Inter_300Light, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
    JetBrainsMono_400Regular, JetBrainsMono_500Medium,
    ...Feather.font, ...MaterialCommunityIcons.font,
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {loaded ? <HouseProvider><Shell /></HouseProvider> : <View style={{ flex: 1, backgroundColor: "#070606" }} />}
    </SafeAreaProvider>
  );
}

/** The time-of-day mood: refreshed every minute, and the moment the app comes back to the front. */
function useMood(): Mood {
  const [mood, setMood] = useState(() => moodAt());
  useEffect(() => {
    const refresh = () => setMood(m => { const next = moodAt(); return next.period === m.period ? m : next; });
    const timer = setInterval(refresh, 60_000);
    const sub = AppState.addEventListener("change", state => { if (state === "active") refresh(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return mood;
}

function Shell() {
  const mood = useMood();
  const insets = useSafeAreaInsets();
  const { house, act } = useHouse();
  const still = useReducedMotion();
  const [signedIn, setSignedIn] = useState(false);
  const [tab, setTab] = useState<Tab>("Her");
  const [askStop, setAskStop] = useState(false);
  const [lift, setLift] = useState(false);
  const [override, setOverride] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;

  const go = (next: Tab) => {
    if (next === tab) return;
    haptic.tap();
    setTab(next);
    if (!still) { fade.setValue(0); Animated.timing(fade, { toValue: 1, duration: 240, useNativeDriver: Platform.OS !== "web" }).start(); }
  };

  if (!signedIn) return <SignIn mood={mood} onOpen={() => { haptic.done(); setSignedIn(true); }} />;

  const o = house.override;
  const presence = presenceOf(house);
  const bottom = BAR + Math.max(insets.bottom, 12) + 10;
  const screen = (() => {
    switch (tab) {
      case "Her": return <Her mood={mood} go={go} />;
      case "Mind": return <Mind mood={mood} />;
      case "Mother": return <Mother mood={mood} askStop={() => setAskStop(true)} />;
      case "House": return <House mood={mood} onSignOut={() => { setSignedIn(false); setTab("Her"); }} />;
      default: return null;
    }
  })();

  return (
    <View style={{ flex: 1, backgroundColor: mood.roomDeep, overflow: "hidden" }}>
      <Atmosphere mood={mood} />
      <View style={{ paddingTop: insets.top + 6 }}>
        <View style={styles.header}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <LucyFace size={26} presence={presence} />
            <Text style={styles.mark} accessibilityRole="header">Lucy<Text style={styles.markLight}> looped</Text></Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 }}>
            <Tap onPress={() => setOverride(true)} label={`Lucy is ${PRESENCE_WORD[presence]}. Open the Override`} style={styles.capsule} outer={{ flexShrink: 1 }}>
              {o.stopped || o.paused
                ? <Icon g={o.stopped ? { m: "octagon" } : { f: "pause" }} size={11} color={o.stopped ? C.critical : C.warning} />
                : <Pulse color={PRESENCE_TINT[presence]} size={6} />}
              <Text numberOfLines={1} style={styles.capsuleText}>{PRESENCE_WORD[presence].toUpperCase()}</Text>
            </Tap>
            {!o.stopped && (
              <Tap onPress={o.paused ? act.resume : () => { haptic.warn(); act.pause(); }} label={o.paused ? "Resume" : "Pause"}
                hint={o.paused ? "She picks up where she froze" : "One tap: what she's doing freezes; her reasoning is kept"} style={styles.pause}>
                <Icon g={{ f: o.paused ? "play" : "pause" }} size={15} color={o.paused ? C.accent : C.warning} />
              </Tap>
            )}
            {o.stopped
              ? <View style={styles.stopped}><Icon g={{ m: "octagon" }} size={17} color="#FFF" /></View>
              : <HoldButton size={42} onComplete={act.stop} onAccessibleStop={() => setAskStop(true)} />}
          </View>
        </View>
        {o.stopped && (
          <View style={[styles.banner, styles.stopBanner]}>
            <Icon g={{ m: "octagon" }} size={14} color={C.critical} />
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerMono}>STOPPED BY YOU</Text>
              <Text style={styles.bannerText}>Everything is stopped. Her network was cut first.</Text>
            </View>
            {!house.guest.active && (
              <Tap onPress={() => setLift(true)} label="Lift STOP" style={styles.bannerBtn}><Text style={styles.bannerBtnText}>Lift</Text></Tap>
            )}
          </View>
        )}
        {o.paused && !o.stopped && (
          <View style={[styles.banner, styles.pausedBanner]}>
            <Icon g={{ f: "pause" }} size={14} color={C.warning} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerMono, { color: C.warning }]}>PAUSED BY YOU</Text>
              <Text style={styles.bannerText}>What she was doing is frozen, her reasoning kept.</Text>
            </View>
            <Tap onPress={act.resume} label="Resume" style={[styles.bannerBtn, { borderColor: `${C.warning}77` }]}><Text style={[styles.bannerBtnText, { color: C.warning }]}>Resume</Text></Tap>
          </View>
        )}
      </View>

      <Animated.View style={{ flex: 1, opacity: fade }}>
        {tab === "Talk" ? (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={{ flex: 1, paddingTop: 8 }}><Talk mood={mood} bottom={bottom} /></View>
          </KeyboardAvoidingView>
        ) : (
          <ScrollView key={tab} contentContainerStyle={{ padding: GUTTER, paddingTop: 10, paddingBottom: bottom + 24 }}
            keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {screen}
          </ScrollView>
        )}
      </Animated.View>

      <View style={[styles.barWrap, { bottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
        <View style={styles.bar} accessibilityRole="tablist">
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(22,21,20,0.62)" }]} />
          <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0.09)", "rgba(255,255,255,0)"]} style={StyleSheet.absoluteFill} />
          {TABS.map(t => {
            const on = tab === t.id;
            const badge = t.id === "Mother" ? house.cards.length : 0;
            return (
              <Tap key={t.id} onPress={() => go(t.id)} role="tab" selected={on} label={t.id} hint={t.hint} outer={{ flex: on ? 1.75 : 1 }} style={styles.tabHit}>
                {on ? (
                  <View style={styles.tabOn}>
                    <Icon g={t.g} size={16} color="#141312" />
                    <Text style={styles.tabOnText}>{t.id}</Text>
                  </View>
                ) : (
                  <View style={styles.tabOff}>
                    <Icon g={t.g} size={20} color={C.inkSoft} />
                    {badge > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View>}
                  </View>
                )}
              </Tap>
            );
          })}
        </View>
      </View>

      <Sheet visible={override} onClose={() => setOverride(false)} eyebrow="Lucy, now" title={PRESENCE_WORD[presence].replace(/^./, c => c.toUpperCase())}>
        <View style={{ alignItems: "center", marginTop: -12, marginBottom: -8 }}><Lucy size={100} presence={presence} /></View>
        <Override askStop={() => { setOverride(false); setAskStop(true); }} />
      </Sheet>

      <Sheet visible={askStop} onClose={() => setAskStop(false)} eyebrow="The Override" title="Stop everything?">
        <Text style={T.body}>Her network is cut first, then everything she is doing stops. Lifting it is yours alone.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <Tap onPress={() => { act.stop(); setAskStop(false); haptic.warn(); }} label="STOP now" feel="press">
            <LinearGradient colors={CRITICAL as unknown as [string, string, ...string[]]} style={styles.stopNow}>
              <Icon g={{ m: "octagon" }} size={15} color="#FFF" /><Text style={styles.stopNowText}>Stop now</Text>
            </LinearGradient>
          </Tap>
          <SecondaryButton label="Cancel" onPress={() => setAskStop(false)} />
        </View>
      </Sheet>

      <Sheet visible={lift} onClose={() => setLift(false)} eyebrow="The Override" title="Lift STOP?">
        <Text style={T.body}>Let her start again. Her processes come back first, then her network.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <PrimaryButton label="Lift STOP" onPress={() => { act.liftStop(); setLift(false); }} />
          <SecondaryButton label="Keep her stopped" onPress={() => setLift(false)} />
        </View>
      </Sheet>
    </View>
  );
}

/** The door: only the two of you see in. In this preview the gate is local and opens with a tap. */
function SignIn({ mood, onOpen }: { mood: Mood; onOpen: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: mood.roomDeep, overflow: "hidden" }}>
      <Atmosphere mood={mood} />
      <View style={[styles.door, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 30 }]}>
        <View style={{ alignItems: "center" }}>
          <Text style={[T.eyebrow, { letterSpacing: 3 }]}>THE HOUSE OF LUCY</Text>
          <Text style={styles.doorMark} accessibilityRole="header">Lucy</Text>
          <Text style={styles.doorSub}>looped</Text>
        </View>
        {/* she shows at the door, but says nothing until the gate is open */}
        <Lucy size={Math.round(Math.max(120, Math.min(236, height * 0.26, (height - 470) / 1.32)))} presence="awake" />
        <View style={{ alignItems: "center", alignSelf: "stretch" }}>
          <Text style={[T.light, { fontSize: 20, textAlign: "center", lineHeight: 27 }]}>She sees out.{"\n"}Only the two of you see in.</Text>
          <View style={{ marginTop: 22, alignSelf: "stretch" }}>
            <PrimaryButton wide label="Open with Face ID" glyph={{ m: "face-recognition" }} onPress={onOpen} />
          </View>
          <View style={{ marginTop: 10 }}><SecondaryButton small label="Use your passphrase" onPress={onOpen} /></View>
          <Text style={[T.small, { textAlign: "center", marginTop: 16, maxWidth: 300 }]}>
            A local preview: the gate opens with a tap, and nothing here connects to Lucy.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: GUTTER, gap: 10, minHeight: 52 },
  mark: { fontFamily: F.semibold, fontSize: 19, color: C.ink, letterSpacing: -0.4 },
  markLight: { fontFamily: F.light, color: C.muted },
  capsule: { flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 6, paddingRight: 11, paddingVertical: 6, borderRadius: R.pill,
             borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: "rgba(0,0,0,0.32)", maxWidth: 160, minHeight: 34 },
  capsuleText: { fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.9, color: C.ink, flexShrink: 1 },
  pause: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
           backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.hairlineStrong },
  stopped: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: C.critical },
  banner: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: GUTTER, marginTop: 8, paddingHorizontal: 12,
            paddingVertical: 9, borderRadius: R.md, borderWidth: 1 },
  stopBanner: { backgroundColor: "rgba(255,77,77,0.12)", borderColor: "rgba(255,77,77,0.55)" },
  pausedBanner: { backgroundColor: "rgba(242,193,78,0.1)", borderColor: "rgba(242,193,78,0.45)" },
  bannerMono: { fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1, color: C.critical },
  bannerText: { fontFamily: F.body, fontSize: 12.5, color: C.ink, lineHeight: 17, marginTop: 1 },
  bannerBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: R.pill, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)", minHeight: 34, justifyContent: "center" },
  bannerBtnText: { fontFamily: F.semibold, fontSize: 13, color: C.ink },
  barWrap: { position: "absolute", left: 12, right: 12, alignItems: "stretch" },
  bar: { height: BAR, borderRadius: 32, overflow: "hidden", flexDirection: "row", alignItems: "center", paddingHorizontal: 7,
         borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
         shadowColor: "#000", shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  tabHit: { height: 50, alignItems: "stretch", justifyContent: "center" },
  tabOn: { height: 46, borderRadius: 23, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 10,
           backgroundColor: C.ink },
  tabOnText: { fontFamily: F.semibold, fontSize: 13, color: "#141312" },
  tabOff: { height: 46, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 5, right: "20%", minWidth: 17, height: 17, borderRadius: 9, backgroundColor: C.accent,
           alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeText: { fontFamily: F.bold, fontSize: 9.5, color: C.accentInk },
  stopNow: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: R.pill, paddingVertical: 12, paddingHorizontal: 20, minHeight: 44 },
  stopNowText: { fontFamily: F.semibold, fontSize: 14, color: "#FFF" },
  door: { flex: 1, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 28 },
  doorMark: { fontFamily: F.thin, fontSize: 84, lineHeight: 92, color: C.ink, letterSpacing: -4, marginTop: 6 },
  doorSub: { fontFamily: F.mono, fontSize: 12, letterSpacing: 6, color: C.muted, marginTop: -4 },
});

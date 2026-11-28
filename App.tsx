import React, { useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  Switch,
  Platform,
} from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { StatusBar } from "expo-status-bar";

type Tab = "Ecosystem" | "Chat" | "Presence" | "Controls";
type NodeData = { id: string; label: string; detail: string; children: string[]; color: string };

const COLORS = {
  ink: "#25313B",
  muted: "#71808A",
  line: "rgba(75, 91, 103, 0.14)",
  glass: "rgba(255,255,255,0.66)",
  silver: "#E8EDF0",
  accent: "#718B9A",
  deep: "#425B6A",
};

const NODES: NodeData[] = [
  { id: "mind", label: "Mind & cognition", detail: "Models of thought, attention, learning, and self-reflection.", children: ["Attention", "Memory architecture", "Reasoning", "Metacognition"], color: "#8197A5" },
  { id: "world", label: "World systems", detail: "Connected maps of places, systems, events, and relationships.", children: ["Geography", "Society", "Natural systems", "Time & events"], color: "#A6A18F" },
  { id: "creation", label: "Creation", detail: "Ideas becoming designs, language, tools, and working artifacts.", children: ["Design", "Writing", "Engineering", "Experiments"], color: "#A58E9B" },
  { id: "self", label: "Identity & continuity", detail: "A map of values, principles, goals, and evolving context.", children: ["Principles", "Long-term goals", "Preferences", "Reflection"], color: "#879C91" },
  { id: "knowledge", label: "Knowledge", detail: "Concepts, evidence, sources, and the links between them.", children: ["Science", "History", "Patterns", "Open questions"], color: "#9A9BAE" },
];

function timePalette() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return { greeting: "Morning light", sky: "#E5E9E9", glow: "#F7E7D5", note: "Cool daylight across the silver." };
  if (hour >= 10 && hour < 16) return { greeting: "Daylight", sky: "#E9EEF0", glow: "#FFFFFF", note: "Clear light, open horizons." };
  if (hour >= 16 && hour < 20) return { greeting: "Golden hour", sky: "#E9E1DC", glow: "#F4D9C0", note: "Warm reflections over the city." };
  return { greeting: "After dark", sky: "#DDE3E8", glow: "#D5DDE8", note: "Quiet silver, with the city beyond." };
}

function FractalMap({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  const points = [
    { x: 160, y: 120, r: 20, id: "mind" },
    { x: 70, y: 68, r: 13, id: "world" },
    { x: 252, y: 68, r: 14, id: "creation" },
    { x: 72, y: 190, r: 14, id: "self" },
    { x: 252, y: 190, r: 14, id: "knowledge" },
    { x: 160, y: 32, r: 7, id: "a" },
    { x: 160, y: 208, r: 7, id: "b" },
    { x: 25, y: 126, r: 6, id: "c" },
    { x: 295, y: 126, r: 6, id: "d" },
  ];
  const edges = [[0,1],[0,2],[0,3],[0,4],[1,5],[2,5],[3,6],[4,6],[1,7],[3,7],[2,8],[4,8],[1,3],[2,4]];
  return (
    <Svg width="100%" height="240" viewBox="0 0 320 240">
      {edges.map(([a,b], i) => <Line key={i} x1={points[a].x} y1={points[a].y} x2={points[b].x} y2={points[b].y} stroke="#8295A1" strokeOpacity={0.28} strokeWidth={1.15} />)}
      {points.map((p, i) => {
        const active = p.id === selected;
        const data = NODES.find(n => n.id === p.id);
        return <React.Fragment key={p.id}>
          <Circle cx={p.x} cy={p.y} r={p.r + (active ? 8 : 5)} fill={data?.color ?? "#9AAAB2"} opacity={active ? 0.13 : 0.08} />
          <Circle cx={p.x} cy={p.y} r={p.r} fill={data?.color ?? "#AAB8BE"} opacity={active ? 0.96 : 0.72} stroke={active ? "#FFFFFF" : "#FFFFFF"} strokeWidth={active ? 2.5 : 1.5} onPress={() => data && onSelect(data.id)} />
        </React.Fragment>;
      })}
      <Path d="M160 98 C139 79 118 81 102 95 M160 142 C180 161 204 158 219 145" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={1} fill="none" />
    </Svg>
  );
}

function Pill({ children, active, onPress }: { children: string; active?: boolean; onPress?: () => void }) {
  return <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}><Text style={[styles.pillText, active && styles.pillTextActive]}>{children}</Text></Pressable>;
}

export default function App() {
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [selected, setSelected] = useState("mind");
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [mic, setMic] = useState(false);
  const [camera, setCamera] = useState(false);
  const [screen, setScreen] = useState(false);
  const [silent, setSilent] = useState(true);
  const palette = useMemo(timePalette, []);
  const node = NODES.find(n => n.id === selected) ?? NODES[0];

  const sendMessage = () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setMessages(current => [...current, trimmed]);
    setQuery("");
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.sky }]}>
      <StatusBar style="dark" />
      <View pointerEvents="none" style={[styles.ambient, { backgroundColor: palette.glow }]} />
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>L U C Y  /  L O O P E D</Text>
          <Text style={styles.brand}>A quieter kind of interface.</Text>
        </View>
        <View style={styles.status}><View style={styles.statusDot} /><Text style={styles.statusText}>LOCAL SHELL</Text></View>
      </View>

      <View style={styles.tabs}>
        {(["Ecosystem", "Chat", "Presence", "Controls"] as Tab[]).map(item =>
          <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.tabSelected]}>
            <Text style={[styles.tabText, tab === item && styles.tabTextSelected]}>{item}</Text>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === "Ecosystem" && <>
          <View style={styles.hero}>
            <Text style={styles.heroKicker}>THE LIVING ATLAS</Text>
            <Text style={styles.heroTitle}>Explore the shape{ "\n" }of what connects.</Text>
            <Text style={styles.heroSub}>A navigable universe of ideas. Follow a thread, open a region, discover what sits beneath it.</Text>
            <View style={styles.timeLine}><Text style={styles.timeLabel}>{palette.greeting.toUpperCase()}</Text><Text style={styles.timeNote}>{palette.note}</Text></View>
          </View>
          <View style={styles.mapCard}>
            <View style={styles.cardHeading}><View><Text style={styles.sectionEyebrow}>FRACTAL FIELD</Text><Text style={styles.sectionTitle}>The ecosystem</Text></View><Text style={styles.liveTag}>OVERVIEW</Text></View>
            <FractalMap selected={selected} onSelect={setSelected} />
            <View style={styles.mapLegend}><View style={styles.legendDot} /><Text style={styles.legendText}>Select a region to unfold its branches</Text></View>
          </View>
          <View style={styles.detailCard}>
            <Text style={styles.sectionEyebrow}>SELECTED REGION</Text>
            <Text style={styles.detailTitle}>{node.label}</Text>
            <Text style={styles.detailBody}>{node.detail}</Text>
            <View style={styles.branchWrap}>{node.children.map((child, i) => <Pill key={child} active={i === 0}>{child}</Pill>)}</View>
            <Pressable style={styles.openButton} onPress={() => setSelected(NODES[(NODES.findIndex(n => n.id === selected) + 1) % NODES.length].id)}>
              <Text style={styles.openButtonText}>Follow another branch</Text><Text style={styles.arrow}>↗</Text>
            </Pressable>
          </View>
          <View style={styles.searchCard}>
            <Text style={styles.sectionEyebrow}>FIND A THREAD</Text>
            <View style={styles.searchRow}><Text style={styles.searchGlyph}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search concepts, or start exploring…" placeholderTextColor="#89959C" style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => { setSelected("knowledge"); }} /></View>
          </View>
        </>}

        {tab === "Chat" && <View style={styles.panel}>
          <Text style={styles.sectionEyebrow}>CONVERSATION SPACE</Text><Text style={styles.heroTitle}>A clear space{ "\n" }to think together.</Text>
          <Text style={styles.heroSub}>This is an interface-only shell. Messaging is local to this preview and is not sent to Lucy.</Text>
          <View style={styles.chatWindow}>
            {messages.length === 0 ? <View style={styles.emptyState}><Text style={styles.emptyGlyph}>◌</Text><Text style={styles.detailTitle}>Nothing here yet.</Text><Text style={styles.detailBody}>Start a note to see how the conversation surface feels.</Text></View> : messages.map((m, i) => <View key={i} style={styles.messageBubble}><Text style={styles.messageText}>{m}</Text></View>)}
          </View>
          <View style={styles.searchRow}><TextInput value={query} onChangeText={setQuery} placeholder="Write a message…" placeholderTextColor="#89959C" style={styles.searchInput} onSubmitEditing={sendMessage} /><Pressable onPress={sendMessage} style={styles.sendButton}><Text style={styles.sendText}>↑</Text></Pressable></View>
        </View>}

        {tab === "Presence" && <View style={styles.panel}>
          <Text style={styles.sectionEyebrow}>PRESENCE / INPUTS</Text><Text style={styles.heroTitle}>Here, without{ "\n" }interrupting.</Text><Text style={styles.heroSub}>Presence is silent by default. Each input is independent and remains off until you choose it.</Text>
          <View style={styles.presenceOrb}><View style={styles.orbInner}><Text style={styles.orbGlyph}>L</Text></View></View>
          <View style={styles.settingRow}><View><Text style={styles.settingTitle}>Microphone</Text><Text style={styles.settingSub}>Audio input</Text></View><Switch value={mic} onValueChange={setMic} trackColor={{ false: "#C7D0D4", true: "#8197A5" }} /></View>
          <View style={styles.settingRow}><View><Text style={styles.settingTitle}>Camera</Text><Text style={styles.settingSub}>Visual input</Text></View><Switch value={camera} onValueChange={setCamera} trackColor={{ false: "#C7D0D4", true: "#8197A5" }} /></View>
          <View style={styles.settingRow}><View><Text style={styles.settingTitle}>Screen</Text><Text style={styles.settingSub}>Shared display input</Text></View><Switch value={screen} onValueChange={setScreen} trackColor={{ false: "#C7D0D4", true: "#8197A5" }} /></View>
          <View style={styles.settingRow}><View><Text style={styles.settingTitle}>Silent presence</Text><Text style={styles.settingSub}>Never initiates speech</Text></View><Switch value={silent} onValueChange={setSilent} trackColor={{ false: "#C7D0D4", true: "#8197A5" }} /></View>
          <Text style={styles.footnote}>These controls are visual placeholders. No device permissions are requested in this build.</Text>
        </View>}

        {tab === "Controls" && <View style={styles.panel}>
          <Text style={styles.sectionEyebrow}>ROOMS / ENVIRONMENT</Text><Text style={styles.heroTitle}>The room{ "\n" }around the mind.</Text><Text style={styles.heroSub}>A simple control surface for Lucy's spaces. All room actions are placeholders in this standalone shell.</Text>
          {["Library", "Gym", "Theater", "Workshop", "Swarm", "Guardhouse"].map((room, i) => <Pressable key={room} style={styles.roomRow}><View style={[styles.roomMark, { backgroundColor: ["#A6A18F","#879C91","#9A9BAE","#A58E9B","#8197A5","#9AA6A8"][i] }]} /><View style={{ flex: 1 }}><Text style={styles.settingTitle}>{room}</Text><Text style={styles.settingSub}>{["Collect · connect · retrieve","Train · practice · refine","Imagine · experience · play","Build · test · iterate","Coordinate · distribute · observe","Protect · verify · govern"][i]}</Text></View><Text style={styles.arrow}>↗</Text></Pressable>)}
          <View style={styles.privacyNote}><Text style={styles.privacyTitle}>Independent by design</Text><Text style={styles.detailBody}>No runtime connection, network requests, analytics, advertising, or telemetry are included.</Text></View>
        </View>}
        <Text style={styles.footer}>LUCY LOOPED  ·  INTERFACE PREVIEW  ·  {Platform.OS.toUpperCase()}</Text>
      </ScrollView>
      <View style={styles.bottomBar}><Text style={styles.bottomLabel}>L</Text><Text style={styles.bottomCaption}>A private space to explore.</Text><View style={styles.bottomIndicator} /></View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  ambient: { position: "absolute", top: -100, right: -80, width: 310, height: 310, borderRadius: 180, opacity: 0.55 },
  header: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { color: "#71808A", fontSize: 9, letterSpacing: 2.2, fontWeight: "700" },
  brand: { color: COLORS.ink, fontSize: 16, fontWeight: "500", marginTop: 5, letterSpacing: -0.3 },
  status: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.56)", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: COLORS.line },
  statusDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: "#8A9F92" },
  statusText: { color: "#64737C", fontSize: 8, letterSpacing: 1.2, fontWeight: "700" },
  tabs: { flexDirection: "row", marginHorizontal: 18, padding: 4, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.42)", borderWidth: 1, borderColor: "rgba(255,255,255,0.65)" },
  tab: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 12 },
  tabSelected: { backgroundColor: "rgba(255,255,255,0.88)", shadowColor: "#6B7A82", shadowOpacity: 0.08, shadowRadius: 8, elevation: 1 },
  tabText: { color: "#77858D", fontSize: 10, fontWeight: "600" },
  tabTextSelected: { color: COLORS.ink },
  content: { paddingHorizontal: 18, paddingTop: 20, paddingBottom: 26 },
  hero: { paddingHorizontal: 5, paddingTop: 8, paddingBottom: 18 },
  heroKicker: { color: "#81919A", fontSize: 9, letterSpacing: 2.1, fontWeight: "700", marginBottom: 12 },
  heroTitle: { color: COLORS.ink, fontSize: 33, lineHeight: 38, letterSpacing: -1.25, fontWeight: "400" },
  heroSub: { color: "#687983", fontSize: 13, lineHeight: 20, marginTop: 12, maxWidth: 330 },
  timeLine: { marginTop: 18, borderLeftWidth: 1.5, borderLeftColor: "#9AABB4", paddingLeft: 11 },
  timeLabel: { color: "#6D7D86", fontSize: 8, letterSpacing: 1.6, fontWeight: "700" },
  timeNote: { color: "#819099", fontSize: 11, marginTop: 4 },
  mapCard: { backgroundColor: "rgba(255,255,255,0.66)", borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.9)", padding: 17, shadowColor: "#687985", shadowOpacity: 0.07, shadowRadius: 18, elevation: 2 },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionEyebrow: { color: "#84939B", fontSize: 8, letterSpacing: 1.8, fontWeight: "700" },
  sectionTitle: { color: COLORS.ink, fontSize: 19, marginTop: 4, letterSpacing: -0.4 },
  liveTag: { color: "#71848E", fontSize: 8, letterSpacing: 1.3, borderWidth: 1, borderColor: COLORS.line, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6 },
  mapLegend: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingBottom: 3 },
  legendDot: { width: 5, height: 5, borderRadius: 4, backgroundColor: "#8DA0AA" },
  legendText: { color: "#85929A", fontSize: 10 },
  detailCard: { marginTop: 12, backgroundColor: "rgba(255,255,255,0.48)", borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,0.75)", padding: 18 },
  detailTitle: { color: COLORS.ink, fontSize: 21, letterSpacing: -0.5, marginTop: 7, fontWeight: "500" },
  detailBody: { color: "#71808A", fontSize: 12, lineHeight: 18, marginTop: 7 },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 14 },
  pill: { borderRadius: 18, borderWidth: 1, borderColor: "rgba(110,130,142,0.18)", paddingHorizontal: 11, paddingVertical: 7, backgroundColor: "rgba(255,255,255,0.48)" },
  pillActive: { backgroundColor: "rgba(128,151,164,0.16)", borderColor: "rgba(110,130,142,0.28)" },
  pillText: { color: "#74838C", fontSize: 10 },
  pillTextActive: { color: "#4D6573", fontWeight: "600" },
  openButton: { marginTop: 17, borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 13, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  openButtonText: { color: "#526B79", fontSize: 11, fontWeight: "600" },
  arrow: { color: "#78909C", fontSize: 18 },
  searchCard: { marginTop: 12, padding: 16, backgroundColor: "rgba(255,255,255,0.46)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.7)" },
  searchRow: { flexDirection: "row", alignItems: "center", marginTop: 10, backgroundColor: "rgba(255,255,255,0.78)", borderRadius: 14, paddingHorizontal: 12, minHeight: 46, borderWidth: 1, borderColor: "rgba(110,130,142,0.13)" },
  searchGlyph: { color: "#81919A", fontSize: 23, marginRight: 8 },
  searchInput: { flex: 1, color: COLORS.ink, fontSize: 12, paddingVertical: 10 },
  panel: { paddingTop: 9 },
  chatWindow: { minHeight: 260, marginTop: 20, marginBottom: 12, padding: 16, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.5)", borderWidth: 1, borderColor: "rgba(255,255,255,0.8)", justifyContent: "center" },
  emptyState: { alignItems: "center", padding: 18 },
  emptyGlyph: { fontSize: 34, color: "#94A5AD", marginBottom: 7 },
  messageBubble: { alignSelf: "flex-end", maxWidth: "85%", backgroundColor: "rgba(128,151,164,0.18)", padding: 12, borderRadius: 16, marginVertical: 5 },
  messageText: { color: COLORS.ink, fontSize: 13, lineHeight: 19 },
  sendButton: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#718B9A", alignItems: "center", justifyContent: "center", marginLeft: 8 },
  sendText: { color: "white", fontSize: 18, fontWeight: "600", marginTop: -2 },
  presenceOrb: { height: 180, alignItems: "center", justifyContent: "center" },
  orbInner: { width: 112, height: 112, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.62)", borderWidth: 1, borderColor: "rgba(255,255,255,0.95)", alignItems: "center", justifyContent: "center", shadowColor: "#7B8E98", shadowOpacity: 0.15, shadowRadius: 24, elevation: 2 },
  orbGlyph: { color: "#8196A1", fontSize: 36, fontWeight: "300" },
  settingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 15, borderTopWidth: 1, borderTopColor: COLORS.line },
  settingTitle: { color: COLORS.ink, fontSize: 13, fontWeight: "500" },
  settingSub: { color: "#87949B", fontSize: 10, marginTop: 4 },
  footnote: { color: "#89969C", fontSize: 10, lineHeight: 16, marginTop: 12 },
  roomRow: { flexDirection: "row", alignItems: "center", paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: COLORS.line, gap: 12 },
  roomMark: { width: 9, height: 36, borderRadius: 5, opacity: 0.85 },
  privacyNote: { marginTop: 20, padding: 16, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.5)" },
  privacyTitle: { color: COLORS.ink, fontSize: 13, fontWeight: "600" },
  footer: { color: "#98A3A8", fontSize: 8, letterSpacing: 1.4, textAlign: "center", marginTop: 25, marginBottom: 8 },
  bottomBar: { height: 44, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "rgba(100,120,130,0.12)", backgroundColor: "rgba(255,255,255,0.25)" },
  bottomLabel: { color: "#748A96", fontSize: 16, fontWeight: "300" },
  bottomCaption: { color: "#8A969D", fontSize: 9, marginLeft: 9, letterSpacing: 0.4, flex: 1 },
  bottomIndicator: { width: 34, height: 3, borderRadius: 3, backgroundColor: "rgba(116,138,150,0.38)" }
});

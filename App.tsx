import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AppState, Keyboard, SafeAreaView, ScrollView, View, Text, Pressable, TextInput,
  Image, ImageBackground, StyleSheet, Switch, Platform, KeyboardAvoidingView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { EcosystemMap } from "./src/components/EcosystemMap";
import { allConcepts, findConcept, findConceptTrail, REGIONS, type Concept, type Region } from "./src/data/ecosystem";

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

const TAB_SYMBOLS: Record<Tab, string> = {
  Ecosystem: "✧", Chat: "◈", Presence: "◉", Controls: "⌘",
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
    <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={[styles.tab, selected && styles.tabSelected]}>
      <Text accessible={false} style={[styles.tabSymbol, selected && styles.tabTextSelected]}>{TAB_SYMBOLS[label]}</Text>
      <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{label}</Text>
    </Pressable>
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
  const [silent, setSilent] = useState(true);
  const [expandedRoom, setExpandedRoom] = useState<string | null>(null);
  const [palette, setPalette] = useState<Palette>(() => getPalette());
  const [depth, setDepth] = useState(2);

  useEffect(() => {
    const refresh = () => setPalette(getPalette());
    refresh();
    const timer = setInterval(refresh, 60_000);
    const appStateSubscription = AppState.addEventListener("change", state => {
      if (state === "active") refresh();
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
      <StatusBar style="light" />
      <View pointerEvents="none" style={[styles.ambient, { backgroundColor: palette.glow }]} />
      <View style={styles.header}>
        <View style={styles.identity}>
          <Image source={LUCY_ART} style={styles.avatar} accessible={false} />
          <View>
            <Text style={styles.brand}>LUCY LOOPED</Text>
            <Text style={styles.eyebrow}>{palette.greeting}</Text>
          </View>
        </View>
        <View style={styles.status}><View style={styles.statusDot} /><Text style={styles.statusText}>STANDALONE</Text></View>
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {(["Ecosystem", "Chat", "Presence", "Controls"] as Tab[]).map(item => (
          <TabButton key={item} label={item} selected={tab === item} onPress={() => setTab(item)} />
        ))}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView key={tab} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {tab === "Ecosystem" && <>
            <View style={styles.card}>
              <View style={styles.cardHeading}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Living Atlas</Text>
                <View style={styles.depthControl}>
                  <Text style={styles.depthLabel}>MAP DEPTH</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Decrease map depth" accessibilityState={{ disabled: depth === 1 }} disabled={depth === 1} onPress={() => setDepth(value => Math.max(1, value - 1))} hitSlop={8} style={[styles.depthButton, depth === 1 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>−</Text></Pressable>
                  <Text style={styles.depthValue}>{depth}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Increase map depth" accessibilityState={{ disabled: depth === 2 }} disabled={depth === 2} onPress={() => setDepth(value => Math.min(2, value + 1))} hitSlop={8} style={[styles.depthButton, depth === 2 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>+</Text></Pressable>
                </View>
              </View>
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
                <TextInput accessibilityLabel="Search concepts across the atlas" value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} placeholder="Search concepts across the atlas…" placeholderTextColor="#A796B8" style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} />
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

          {tab === "Chat" && <View style={styles.panel}>
            <View style={styles.screenHeading}>
              <Text accessibilityRole="header" style={styles.heroTitle}>Lucy Chat</Text>
              <Text style={styles.localNoticeText}>LOCAL PREVIEW</Text>
            </View>
            <View style={[styles.chatWindow, messages.length === 0 && styles.chatWindowEmpty]}>
              {messages.length === 0 ? <View style={styles.emptyState}><Image source={LUCY_ART} style={styles.chatPortrait} accessibilityLabel="Lucy, a diamond-crowned iridescent octopus" /><Text style={styles.detailTitle}>Start a conversation</Text><Text style={styles.detailBody}>Messages stay in this preview.</Text></View> : messages.map(message => (
                <View key={message.id} style={styles.messageWrap}><Text style={styles.messageTime}>{message.time}</Text><View style={styles.messageBubble}><Text style={styles.messageText}>{message.text}</Text></View></View>
              ))}
            </View>
            <View style={styles.chatComposer}>
              <TextInput accessibilityLabel="Write a local preview message" value={chatDraft} onChangeText={setChatDraft} maxLength={4000} placeholder="Write a message…" placeholderTextColor="#A796B8" style={styles.chatInput} multiline textAlignVertical="top" returnKeyType="default" />
              <Pressable accessibilityRole="button" accessibilityLabel="Add local message" accessibilityState={{ disabled: !chatDraft.trim() }} disabled={!chatDraft.trim()} onPress={sendMessage} style={[styles.sendButton, !chatDraft.trim() && styles.sendButtonDisabled]}><Text style={styles.sendText}>↑</Text></Pressable>
            </View>
          </View>}

          {tab === "Presence" && <View style={styles.panel}>
            <Text accessibilityRole="header" style={styles.heroTitle}>Presence</Text>
            <View style={styles.presenceVisual}>
              <Image source={LUCY_ART} style={styles.presencePortrait} accessibilityLabel="Lucy's crowned octopus portrait" />
              <Text style={styles.presenceCaption}>{silent ? "SILENT PRESENCE" : "PRESENCE SETTINGS"}</Text>
            </View>
            <View style={styles.settingsCard}>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Microphone</Text><Text style={styles.settingSub}>Audio input · currently local toggle only</Text></View><Switch accessibilityLabel="Microphone input, interface preview only" accessibilityHint="This switch does not activate the microphone." value={mic} onValueChange={setMic} trackColor={{ false: "#4B405D", true: "#8A54CB" }} /></View>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Camera</Text><Text style={styles.settingSub}>Visual input · no camera access requested</Text></View><Switch accessibilityLabel="Camera input, interface preview only" accessibilityHint="This switch does not access the camera." value={camera} onValueChange={setCamera} trackColor={{ false: "#4B405D", true: "#8A54CB" }} /></View>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Screen</Text><Text style={styles.settingSub}>Display input · no screen capture</Text></View><Switch accessibilityLabel="Screen input, interface preview only" accessibilityHint="This switch does not capture the screen." value={screen} onValueChange={setScreen} trackColor={{ false: "#4B405D", true: "#8A54CB" }} /></View>
              <View style={[styles.settingRow, styles.settingLast]}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Silent presence</Text><Text style={styles.settingSub}>Never initiates speech</Text></View><Switch accessibilityLabel="Silent presence preference" accessibilityHint="This is a local interface preference only." value={silent} onValueChange={setSilent} trackColor={{ false: "#4B405D", true: "#8A54CB" }} /></View>
            </View>
            <View style={styles.privacyCard}><Text style={styles.privacyTitle}>Nothing is listening.</Text><Text style={styles.detailBody}>These are interface-state controls only. They do not request permissions, activate sensors, or transmit data.</Text></View>
          </View>}

          {tab === "Controls" && <View style={styles.panel}>
            <ImageBackground source={PALACE_ART} style={styles.roomHero} imageStyle={styles.roomHeroImage}>
              <View style={styles.roomHeroShade}>
                <Text accessibilityRole="header" style={styles.heroTitle}>Lucy’s Rooms</Text>
                <Text style={styles.detailBody}>Select a room to explore its purpose.</Text>
              </View>
            </ImageBackground>
            <View style={styles.roomsCard}>
              {ROOMS.map((room, index) => {
                const open = expandedRoom === room.id;
                return <View key={room.id} style={[styles.roomBlock, index === ROOMS.length - 1 && styles.roomBlockLast]}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${open ? "Collapse" : "Expand"} ${room.name} room details`} accessibilityHint="Shows the purpose of this standalone room placeholder." accessibilityState={{ expanded: open }} onPress={() => setExpandedRoom(open ? null : room.id)} style={styles.roomRow}>
                    <View style={[styles.roomMark, { backgroundColor: ["#A6A18F","#879C91","#9A9BAE","#A58E9B","#8197A5","#9AA6A8"][index] }]} />
                    <View style={styles.roomCopy}><Text style={styles.settingTitle}>{room.name}</Text><Text style={styles.settingSub}>{room.verbs}</Text></View>
                    <Text style={styles.roomChevron}>{open ? "−" : "+"}</Text>
                  </Pressable>
                  {open && <View style={styles.roomDetail}>{ROOM_ART[room.id] && <Image source={ROOM_ART[room.id]} style={styles.roomArtwork} accessible={false} />}<Text style={styles.roomDescription}>{room.description}</Text><Text style={styles.roomState}>STANDALONE PLACEHOLDER · NOT CONNECTED</Text></View>}
                </View>;
              })}
            </View>
            <View style={styles.privacyCard}><Text style={styles.privacyTitle}>Independent by design</Text><Text style={styles.detailBody}>No runtime connection, network requests, analytics, advertising, or telemetry are included in this interface shell.</Text></View>
          </View>}

        </ScrollView>
      </KeyboardAvoidingView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  identity: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
  avatar: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: "#D2A4EB" },
  tabSymbol: { color: "#C39AE7", fontSize: 17, marginBottom: 2 },
  screenHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  chatPortrait: { width: 180, height: 180, borderRadius: 90, borderWidth: 1, borderColor: "#A16ED3", marginBottom: 12 },
  presencePortrait: { width: 200, height: 200, borderRadius: 100, borderWidth: 1, borderColor: "#B992E1" },
  roomHero: { minHeight: 210, justifyContent: "flex-end", marginBottom: 14, backgroundColor: "#171024", borderRadius: 18, overflow: "hidden" },
  roomHeroImage: { opacity: 0.82 },
  roomHeroShade: { padding: 16, backgroundColor: "rgba(13,8,23,0.85)" },
  roomArtwork: { width: "100%", height: 134, borderRadius: 12, marginBottom: 9 },
  flex: { flex: 1 },
  ambient: { position: "absolute", top: -115, right: -95, width: 330, height: 330, borderRadius: 180, opacity: 0.58 },
  header: { paddingHorizontal: 22, paddingTop: 9, paddingBottom: 15, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { color: "#CEBDE0", fontSize: 11, letterSpacing: 2.2, fontWeight: "700" },
  brand: { color: "#FAF2FF", fontSize: 18, fontWeight: "700", letterSpacing: 2 },
  status: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#191326", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: "#382A50" },
  statusDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: "#8A9F92" },
  statusText: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1.1, fontWeight: "700" },
  tabs: { flexDirection: "row", marginHorizontal: 17, padding: 4, borderRadius: 16, backgroundColor: "#191326", borderWidth: 1, borderColor: "#33264C" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 12 },
  tabSelected: { backgroundColor: "#3B2655", shadowColor: "#6B7A82", shadowOpacity: 0.08, shadowRadius: 8, elevation: 1 },
  tabText: { color: "#CEBDE0", fontSize: 10, fontWeight: "600" },
  tabTextSelected: { color: "#FFDCAD" },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 14, paddingTop: 14, paddingBottom: 28 },
  heroTitle: { color: "#FAF2FF", fontSize: 33, lineHeight: 38, letterSpacing: -1.25, fontWeight: "400", marginTop: 9 },
  card: { backgroundColor: "#191326", borderRadius: 20, borderWidth: 1, borderColor: "#533B6B", padding: 11, shadowColor: "#687985", shadowOpacity: 0.07, shadowRadius: 18, elevation: 2 },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 7 },
  sectionEyebrow: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1.8, fontWeight: "700" },
  sectionTitle: { color: "#FAF2FF", fontSize: 25, flexShrink: 1, marginRight: 8, letterSpacing: -0.7, fontWeight: "600" },
  depthControl: { flexDirection: "row", alignItems: "center", gap: 7 },
  depthLabel: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1.2, fontWeight: "700", marginRight: 2 },
  depthButton: { width: 32, height: 32, borderRadius: 14, backgroundColor: "#382956", alignItems: "center", justifyContent: "center" },
  depthButtonText: { color: "#CEBDE0", fontSize: 16, lineHeight: 19 },
  depthButtonDisabled: { opacity: 0.35 },
  depthValue: { color: "#CEBDE0", fontSize: 11, fontWeight: "700", minWidth: 9, textAlign: "center" },
  regionTabs: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  regionTab: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 9, borderWidth: 1, borderColor: "#382A50", backgroundColor: "#191326" },
  regionTabSelected: { backgroundColor: "#33264C", borderColor: "#382A50" },
  regionDot: { width: 6, height: 6, borderRadius: 4 },
  regionTabText: { color: "#CEBDE0", fontSize: 9 },
  regionTabTextSelected: { color: "#CEBDE0", fontWeight: "700" },
  legendRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingTop: 12, paddingBottom: 2 },
  legendDot: { width: 5, height: 5, borderRadius: 4 },
  legendText: { color: "#CEBDE0", fontSize: 9 },
  detailCard: { marginTop: 12, backgroundColor: "#191326", borderRadius: 22, borderWidth: 1, borderColor: "#33264C", padding: 17 },
  detailTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  detailTitle: { color: "#FAF2FF", fontSize: 21, letterSpacing: -0.5, marginTop: 7, fontWeight: "500" },
  detailSubtitle: { color: "#CEBDE0", fontSize: 12, lineHeight: 18, marginTop: 7 },
  breadcrumbs: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 10 },
  breadcrumbText: { color: "#CEBDE0", fontSize: 11, textDecorationLine: "underline" },
  breadcrumbSeparator: { color: "#CEBDE0", fontSize: 10 },
  breadcrumbCurrent: { color: "#CEBDE0", fontSize: 11, fontWeight: "600", maxWidth: 150 },
  detailBody: { color: "#CEBDE0", fontSize: 13, lineHeight: 19, marginTop: 7 },
  backButton: { borderWidth: 1, borderColor: "#382A50", borderRadius: 14, paddingHorizontal: 9, paddingVertical: 7 },
  backButtonText: { color: "#CEBDE0", fontSize: 11, fontWeight: "600" },
  branchHeader: { flexDirection: "row", justifyContent: "space-between", marginTop: 17, marginBottom: 9 },
  branchHeading: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1.4, fontWeight: "700" },
  branchCount: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1 },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  pill: { borderRadius: 18, borderWidth: 1, borderColor: "#382A50", paddingHorizontal: 10, paddingVertical: 7, backgroundColor: "#191326" },
  pillActive: { backgroundColor: "#382956", borderColor: "#382A50" },
  pillText: { color: "#CEBDE0", fontSize: 10 },
  pillTextActive: { color: "#CEBDE0", fontWeight: "600" },
  leafNote: { color: "#CEBDE0", fontSize: 10, lineHeight: 15, marginTop: 11 },
  connectionArea: { borderTopWidth: 1, borderTopColor: "#382A50", marginTop: 17, paddingTop: 13 },
  searchCard: { marginTop: 12, padding: 15, backgroundColor: "#191326", borderRadius: 20, borderWidth: 1, borderColor: "#33264C" },
  searchRow: { flexDirection: "row", alignItems: "center", marginTop: 10, backgroundColor: "#33264C", borderRadius: 14, paddingHorizontal: 12, minHeight: 45, borderWidth: 1, borderColor: "#382A50" },
  searchGlyph: { color: "#CEBDE0", fontSize: 22, marginRight: 8 },
  searchInput: { flex: 1, color: "#FAF2FF", fontSize: 12, paddingVertical: 10 },
  clearSearch: { paddingHorizontal: 6, paddingVertical: 3 },
  clearSearchText: { color: "#CEBDE0", fontSize: 20 },
  results: { marginTop: 7 },
  resultSummary: { color: "#CEBDE0", fontSize: 11, paddingVertical: 7 },
  resultRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#382A50" },
  resultMark: { width: 6, height: 28, borderRadius: 4 },
  resultTitle: { color: "#CEBDE0", fontSize: 11, fontWeight: "600" },
  resultMeta: { color: "#CEBDE0", fontSize: 11, lineHeight: 13, marginTop: 3 },
  noResults: { color: "#CEBDE0", fontSize: 10, paddingVertical: 12 },
  arrow: { color: "#CEBDE0", fontSize: 17 },
  panel: { paddingTop: 8 },
  localNoticeText: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1.1, fontWeight: "700" },
  chatWindow: { minHeight: 250, marginTop: 17, marginBottom: 10, padding: 14, borderRadius: 22, backgroundColor: "#191326", borderWidth: 1, borderColor: "#33264C" },
  chatWindowEmpty: { justifyContent: "center" },
  emptyState: { alignItems: "center", padding: 18 },
  messageWrap: { alignItems: "flex-end", marginVertical: 5 },
  messageTime: { color: "#CEBDE0", fontSize: 10, marginBottom: 4, marginRight: 4 },
  messageBubble: { maxWidth: "88%", backgroundColor: "#332650", paddingHorizontal: 13, paddingVertical: 10, borderRadius: 16 },
  messageText: { color: "#FAF2FF", fontSize: 13, lineHeight: 19 },
  chatComposer: { flexDirection: "row", alignItems: "flex-end", backgroundColor: "#33264C", borderRadius: 17, padding: 7, borderWidth: 1, borderColor: "#382A50" },
  chatInput: { flex: 1, color: "#FAF2FF", fontSize: 12, minHeight: 38, maxHeight: 110, paddingHorizontal: 8, paddingTop: 9, paddingBottom: 8 },
  sendButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#6745A0", alignItems: "center", justifyContent: "center", marginLeft: 7 },
  sendButtonDisabled: { opacity: 0.45 },
  sendText: { color: "#FFFFFF", fontSize: 19, fontWeight: "600", marginTop: -2 },
  presenceVisual: { height: 254, alignItems: "center", justifyContent: "center" },
  presenceCaption: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1.8, marginTop: 10 },
  settingsCard: { backgroundColor: "#191326", borderRadius: 20, paddingHorizontal: 15, borderWidth: 1, borderColor: "#33264C" },
  settingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#382A50" },
  settingLast: { borderBottomWidth: 0 },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { color: "#FAF2FF", fontSize: 12, fontWeight: "500" },
  settingSub: { color: "#CEBDE0", fontSize: 11, lineHeight: 14, marginTop: 4 },
  privacyCard: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: "#191326", borderWidth: 1, borderColor: "#33264C" },
  privacyTitle: { color: "#CEBDE0", fontSize: 12, fontWeight: "600" },
  roomsCard: { paddingHorizontal: 15, backgroundColor: "#191326", borderRadius: 20, borderWidth: 1, borderColor: "#33264C" },
  roomBlock: { borderBottomWidth: 1, borderBottomColor: "#382A50" },
  roomBlockLast: { borderBottomWidth: 0 },
  roomRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: 12 },
  roomMark: { width: 7, height: 35, borderRadius: 5, opacity: 0.85 },
  roomCopy: { flex: 1 },
  roomChevron: { color: "#CEBDE0", fontSize: 19, paddingHorizontal: 5 },
  roomDetail: { paddingLeft: 19, paddingRight: 8, paddingBottom: 14 },
  roomDescription: { color: "#CEBDE0", fontSize: 10, lineHeight: 16 },
  roomState: { color: "#CEBDE0", fontSize: 10, letterSpacing: 1.1, marginTop: 9 },
});

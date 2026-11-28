import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AppState, Keyboard, SafeAreaView, ScrollView, View, Text, Pressable, TextInput,
  StyleSheet, Switch, Platform, KeyboardAvoidingView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { EcosystemMap } from "./src/components/EcosystemMap";
import { FractalRegion } from "./src/components/FractalRegion";
import { allConcepts, findConcept, findConceptTrail, REGIONS, type Concept, type Region } from "./src/data/ecosystem";

type Tab = "Ecosystem" | "Chat" | "Presence" | "Controls";
type Palette = { greeting: string; sky: string; glow: string; note: string };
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
  if (hour >= 5 && hour < 10) return { greeting: "Morning light", sky: "#0D130F", glow: "#51755A", note: "First light moving through the leaves." };
  if (hour >= 10 && hour < 16) return { greeting: "Daylight", sky: "#0B100E", glow: "#41685A", note: "Bright shade. The garden at full green." };
  if (hour >= 16 && hour < 20) return { greeting: "Golden hour", sky: "#100C08", glow: "#8A5A2E", note: "Ember light caught in the branches." };
  return { greeting: "After dark", sky: "#060809", glow: "#2E4A66", note: "Moonlight on still water." };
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

export default function App() {
  const [tab, setTab] = useState<Tab>("Ecosystem");
  const [regionId, setRegionId] = useState("mind");
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const messageSequence = useRef(0);
  const chatScrollRef = useRef<ScrollView>(null);
  const [mic, setMic] = useState(false);
  const [camera, setCamera] = useState(false);
  const [screen, setScreen] = useState(false);
  const [silent, setSilent] = useState(true);
  const [expandedRoom, setExpandedRoom] = useState<string | null>(null);
  const [palette, setPalette] = useState<Palette>(() => getPalette());
  const [depth, setDepth] = useState(3);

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
        <View>
          <Text style={styles.eyebrow}>L U C Y  /  L O O P E D</Text>
          <Text style={styles.brand}>A quieter kind of interface.</Text>
        </View>
        <View style={styles.status}><View style={styles.statusDot} /><Text style={styles.statusText}>STANDALONE</Text></View>
      </View>

      <View style={styles.tabs} accessibilityRole="tablist">
        {(["Ecosystem", "Chat", "Presence", "Controls"] as Tab[]).map(item => (
          <TabButton key={item} label={item} selected={tab === item} onPress={() => setTab(item)} />
        ))}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {tab === "Chat" ? (
          <View style={styles.chatLayout}>
            <View style={styles.chatHead}>
              <SectionLabel>Conversation space</SectionLabel>
              <Text style={styles.heroTitle}>A clear space{"\n"}to think together.</Text>
              <Text style={styles.heroSub}>A local interface preview. Messages remain on this screen and are not sent to Lucy or any server.</Text>
              <View style={styles.localNotice}><View style={styles.localNoticeDot} /><Text style={styles.localNoticeText}>LOCAL ONLY · NO BACKEND CONNECTION</Text></View>
            </View>
            <ScrollView ref={chatScrollRef} style={styles.chatScroll} contentContainerStyle={[styles.chatScrollContent, messages.length === 0 && styles.chatScrollEmpty]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: true })}>
              {messages.length === 0 ? <View style={styles.emptyState}><Text style={styles.emptyGlyph}>◌</Text><Text style={styles.detailTitle}>Nothing here yet.</Text><Text style={styles.detailBody}>Use this space to test the conversation layout.</Text></View> : messages.map(message => (
                <View key={message.id} style={styles.messageWrap}><Text style={styles.messageTime}>{message.time}</Text><View style={styles.messageBubble}><Text style={styles.messageText}>{message.text}</Text></View></View>
              ))}
            </ScrollView>
            <View style={styles.chatDock}>
              <View style={styles.chatComposer}>
                <TextInput accessibilityLabel="Write a local preview message" value={chatDraft} onChangeText={setChatDraft} maxLength={4000} placeholder="Write a message…" placeholderTextColor="#71857A" style={styles.chatInput} multiline textAlignVertical="top" returnKeyType="default" />
                <Pressable accessibilityRole="button" accessibilityLabel="Add local message" accessibilityState={{ disabled: !chatDraft.trim() }} disabled={!chatDraft.trim()} onPress={sendMessage} style={[styles.sendButton, !chatDraft.trim() && styles.sendButtonDisabled]}><Text style={styles.sendText}>↑</Text></Pressable>
              </View>
              <Text style={styles.footnote}>This is intentionally not an AI connection. A future integration will require a separately designed and explicitly authorized interface.</Text>
            </View>
          </View>
        ) : (
        <ScrollView key={tab} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
                  <Text style={styles.depthLabel}>FRACTAL DEPTH</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Decrease fractal depth" accessibilityState={{ disabled: depth === 1 }} disabled={depth === 1} onPress={() => setDepth(value => Math.max(1, value - 1))} hitSlop={8} style={[styles.depthButton, depth === 1 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>−</Text></Pressable>
                  <Text style={styles.depthValue}>{depth}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Increase fractal depth" accessibilityState={{ disabled: depth === 4 }} disabled={depth === 4} onPress={() => setDepth(value => Math.min(4, value + 1))} hitSlop={8} style={[styles.depthButton, depth === 4 && styles.depthButtonDisabled]}><Text style={styles.depthButtonText}>+</Text></Pressable>
                </View>
              </View>
              <Text style={styles.mapIntro}>Each region grows in its own shape. Tap the form to return to the region root.</Text>
              <FractalRegion region={region} selected={conceptId === null} depth={depth} onPress={() => setConceptId(null)} />
              <View style={styles.regionTabs} accessibilityRole="tablist">
                {REGIONS.map(item => (
                  <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={`Show ${item.label} region`} accessibilityState={{ selected: regionId === item.id }} onPress={() => chooseRegion(item.id)} style={[styles.regionTab, regionId === item.id && styles.regionTabSelected]}>
                    <View style={[styles.regionDot, { backgroundColor: item.color }]} />
                    <Text numberOfLines={1} style={[styles.regionTabText, regionId === item.id && styles.regionTabTextSelected]}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={[styles.card, styles.cardSpaced]}>
              <View style={styles.cardHeading}>
                <View><SectionLabel>Relationship map</SectionLabel><Text style={styles.sectionTitle}>Follow the threads</Text></View>
              </View>
              <Text style={styles.mapIntro}>Choose a region, then select a node to follow its actual connections.</Text>
              <EcosystemMap region={region} rootLabel={selectedConcept?.label ?? region.label} children={selectedConcept?.children ?? region.concepts} depth={2} onSelect={id => chooseConcept(id)} />
              <View style={styles.legendRow}><View style={[styles.legendDot, { backgroundColor: region.color }]} /><Text style={styles.legendText}>Relationship map · 2 visible concept levels</Text></View>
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
                <TextInput accessibilityLabel="Search concepts across the atlas" value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} placeholder="Search concepts across the atlas…" placeholderTextColor="#71857A" style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} />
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

          {tab === "Presence" && <View style={styles.panel}>
            <SectionLabel>Presence / inputs</SectionLabel>
            <Text style={styles.heroTitle}>Here, without{"\n"}interrupting.</Text>
            <Text style={styles.heroSub}>Presence is silent by default. Each input is independent and stays off until you choose it.</Text>
            <View style={styles.presenceVisual}>
              <View style={styles.presenceRing}><View style={styles.presenceCore}><Text style={styles.presenceGlyph}>L</Text></View></View>
              <Text style={styles.presenceCaption}>{silent ? "SILENT PRESENCE" : "PRESENCE SETTINGS"}</Text>
            </View>
            <View style={styles.settingsCard}>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Microphone</Text><Text style={styles.settingSub}>Audio input · currently local toggle only</Text></View><Switch accessibilityLabel="Microphone input, interface preview only" accessibilityHint="This switch does not activate the microphone." value={mic} onValueChange={setMic} trackColor={{ false: "#26312A", true: "#7FB08A" }} /></View>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Camera</Text><Text style={styles.settingSub}>Visual input · no camera access requested</Text></View><Switch accessibilityLabel="Camera input, interface preview only" accessibilityHint="This switch does not access the camera." value={camera} onValueChange={setCamera} trackColor={{ false: "#26312A", true: "#7FB08A" }} /></View>
              <View style={styles.settingRow}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Screen</Text><Text style={styles.settingSub}>Display input · no screen capture</Text></View><Switch accessibilityLabel="Screen input, interface preview only" accessibilityHint="This switch does not capture the screen." value={screen} onValueChange={setScreen} trackColor={{ false: "#26312A", true: "#7FB08A" }} /></View>
              <View style={[styles.settingRow, styles.settingLast]}><View style={styles.settingCopy}><Text style={styles.settingTitle}>Silent presence</Text><Text style={styles.settingSub}>Never initiates speech</Text></View><Switch accessibilityLabel="Silent presence preference" accessibilityHint="This is a local interface preference only." value={silent} onValueChange={setSilent} trackColor={{ false: "#26312A", true: "#7FB08A" }} /></View>
            </View>
            <View style={styles.privacyCard}><Text style={styles.privacyTitle}>Nothing is listening.</Text><Text style={styles.detailBody}>These are interface-state controls only. They do not request permissions, activate sensors, or transmit data.</Text></View>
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
                    <View style={[styles.roomMark, { backgroundColor: ["#B9CC7E","#8FD6AE","#C0AEEB","#E3A7C3","#9CC5E5","#7FB08A"][index] }]} />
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
        </ScrollView>
        )}
      </KeyboardAvoidingView>

      <View style={styles.bottomBar}><Text style={styles.bottomLabel}>L</Text><Text style={styles.bottomCaption}>A private space to explore.</Text><View style={styles.bottomIndicator} /></View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  ambient: { position: "absolute", top: -115, right: -95, width: 330, height: 330, borderRadius: 180, opacity: 0.5 },
  header: { paddingHorizontal: 22, paddingTop: 9, paddingBottom: 15, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { color: "#8CA294", fontSize: 10, letterSpacing: 2.2, fontWeight: "700" },
  brand: { color: "#EDF3EE", fontSize: 17, fontWeight: "500", marginTop: 5, letterSpacing: -0.3 },
  status: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  statusDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: "#8FD6AE" },
  statusText: { color: "#9DB4A6", fontSize: 9, letterSpacing: 1.1, fontWeight: "700" },
  tabs: { flexDirection: "row", marginHorizontal: 17, padding: 4, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 12 },
  tabSelected: { backgroundColor: "rgba(143,214,174,0.16)", shadowColor: "#000000", shadowOpacity: 0.25, shadowRadius: 8, elevation: 1 },
  tabText: { color: "#8CA294", fontSize: 12, fontWeight: "600" },
  tabTextSelected: { color: "#EDF3EE" },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 32 },
  hero: { paddingHorizontal: 5, paddingTop: 7, paddingBottom: 17 },
  heroKicker: { color: "#7FB08A", fontSize: 10, letterSpacing: 2.1, fontWeight: "700", marginBottom: 12 },
  heroTitle: { color: "#F2F6F1", fontSize: 33, lineHeight: 38, letterSpacing: -1.25, fontWeight: "400", marginTop: 9 },
  heroSub: { color: "#A9BBB0", fontSize: 14, lineHeight: 21, marginTop: 12, maxWidth: 340 },
  timeLine: { marginTop: 17, borderLeftWidth: 1.5, borderLeftColor: "#51755A", paddingLeft: 11 },
  timeLabel: { color: "#8CA294", fontSize: 10, letterSpacing: 1.6, fontWeight: "700" },
  timeNote: { color: "#93A89B", fontSize: 12, marginTop: 4 },
  card: { backgroundColor: "rgba(255,255,255,0.045)", borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", padding: 15, shadowColor: "#000000", shadowOpacity: 0.3, shadowRadius: 18, elevation: 2 },
  cardSpaced: { marginTop: 12 },
  cardHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 7 },
  sectionEyebrow: { color: "#7FB08A", fontSize: 10, letterSpacing: 1.8, fontWeight: "700" },
  sectionTitle: { color: "#EDF3EE", fontSize: 20, marginTop: 4, letterSpacing: -0.4 },
  mapIntro: { color: "#93A89B", fontSize: 12, lineHeight: 17, marginTop: 7, marginBottom: 4 },
  depthControl: { flexDirection: "row", alignItems: "center", gap: 7 },
  depthLabel: { color: "#8CA294", fontSize: 9, letterSpacing: 1.2, fontWeight: "700", marginRight: 2 },
  depthButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  depthButtonText: { color: "#C9D8CC", fontSize: 16, lineHeight: 19 },
  depthButtonDisabled: { opacity: 0.35 },
  depthValue: { color: "#EDF3EE", fontSize: 12, fontWeight: "700", minWidth: 9, textAlign: "center" },
  regionTabs: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  regionTab: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", backgroundColor: "rgba(255,255,255,0.04)" },
  regionTabSelected: { backgroundColor: "rgba(143,214,174,0.14)", borderColor: "rgba(143,214,174,0.35)" },
  regionDot: { width: 6, height: 6, borderRadius: 4 },
  regionTabText: { color: "#9DB4A6", fontSize: 11 },
  regionTabTextSelected: { color: "#EDF3EE", fontWeight: "700" },
  legendRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingTop: 12, paddingBottom: 2 },
  legendDot: { width: 5, height: 5, borderRadius: 4 },
  legendText: { color: "#8CA294", fontSize: 10 },
  detailCard: { marginTop: 12, backgroundColor: "rgba(255,255,255,0.04)", borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", padding: 17 },
  detailTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  detailTitle: { color: "#EDF3EE", fontSize: 22, letterSpacing: -0.5, marginTop: 7, fontWeight: "500" },
  detailSubtitle: { color: "#A9BBB0", fontSize: 13, lineHeight: 19, marginTop: 7 },
  breadcrumbs: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 10 },
  breadcrumbText: { color: "#8FD6AE", fontSize: 11, textDecorationLine: "underline" },
  breadcrumbSeparator: { color: "#5F7263", fontSize: 11 },
  breadcrumbCurrent: { color: "#EDF3EE", fontSize: 11, fontWeight: "600", maxWidth: 150 },
  detailBody: { color: "#9DB4A6", fontSize: 12, lineHeight: 18, marginTop: 7 },
  backButton: { borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", borderRadius: 14, paddingHorizontal: 9, paddingVertical: 7 },
  backButtonText: { color: "#C9D8CC", fontSize: 10, fontWeight: "600" },
  branchHeader: { flexDirection: "row", justifyContent: "space-between", marginTop: 17, marginBottom: 9 },
  branchHeading: { color: "#7FB08A", fontSize: 10, letterSpacing: 1.4, fontWeight: "700" },
  branchCount: { color: "#71857A", fontSize: 9, letterSpacing: 1 },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  pill: { borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)", paddingHorizontal: 11, paddingVertical: 8, backgroundColor: "rgba(255,255,255,0.05)" },
  pillActive: { backgroundColor: "rgba(143,214,174,0.16)", borderColor: "rgba(143,214,174,0.4)" },
  pillText: { color: "#B9CAB9", fontSize: 12 },
  pillTextActive: { color: "#EDF3EE", fontWeight: "600" },
  leafNote: { color: "#8CA294", fontSize: 11, lineHeight: 16, marginTop: 11 },
  connectionArea: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.09)", marginTop: 17, paddingTop: 13 },
  searchCard: { marginTop: 12, padding: 15, backgroundColor: "rgba(255,255,255,0.04)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  searchRow: { flexDirection: "row", alignItems: "center", marginTop: 10, backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 14, paddingHorizontal: 12, minHeight: 45, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  searchGlyph: { color: "#7FB08A", fontSize: 22, marginRight: 8 },
  searchInput: { flex: 1, color: "#EDF3EE", fontSize: 13, paddingVertical: 10 },
  clearSearch: { paddingHorizontal: 6, paddingVertical: 3 },
  clearSearchText: { color: "#9DB4A6", fontSize: 20 },
  results: { marginTop: 7 },
  resultSummary: { color: "#8CA294", fontSize: 10, paddingVertical: 7 },
  resultRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" },
  resultMark: { width: 6, height: 28, borderRadius: 4 },
  resultTitle: { color: "#DCE8DC", fontSize: 12, fontWeight: "600" },
  resultMeta: { color: "#8CA294", fontSize: 11, lineHeight: 15, marginTop: 3 },
  noResults: { color: "#8CA294", fontSize: 11, paddingVertical: 12 },
  arrow: { color: "#8FD6AE", fontSize: 17 },
  panel: { paddingTop: 8 },
  localNotice: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 16, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.06)" },
  localNoticeDot: { width: 5, height: 5, borderRadius: 4, backgroundColor: "#8FD6AE" },
  localNoticeText: { color: "#9DB4A6", fontSize: 9, letterSpacing: 1.1, fontWeight: "700" },
  chatLayout: { flex: 1 },
  chatHead: { paddingHorizontal: 23, paddingTop: 26 },
  chatScroll: { flex: 1, marginTop: 17 },
  chatScrollContent: { paddingHorizontal: 18, paddingBottom: 12, flexGrow: 1 },
  chatScrollEmpty: { justifyContent: "center" },
  chatDock: { paddingHorizontal: 18, paddingBottom: 10 },
  emptyState: { alignItems: "center", padding: 18 },
  emptyGlyph: { fontSize: 34, color: "#51755A", marginBottom: 7 },
  messageWrap: { alignItems: "flex-end", marginVertical: 5 },
  messageTime: { color: "#71857A", fontSize: 9, marginBottom: 4, marginRight: 4 },
  messageBubble: { maxWidth: "88%", backgroundColor: "rgba(143,214,174,0.15)", paddingHorizontal: 13, paddingVertical: 10, borderRadius: 16 },
  messageText: { color: "#EDF3EE", fontSize: 14, lineHeight: 20 },
  chatComposer: { flexDirection: "row", alignItems: "flex-end", backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 17, padding: 7, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  chatInput: { flex: 1, color: "#EDF3EE", fontSize: 13, minHeight: 38, maxHeight: 110, paddingHorizontal: 8, paddingTop: 9, paddingBottom: 8 },
  sendButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#7FB08A", alignItems: "center", justifyContent: "center", marginLeft: 7 },
  sendButtonDisabled: { opacity: 0.45 },
  sendText: { color: "#08130B", fontSize: 19, fontWeight: "600", marginTop: -2 },
  footnote: { color: "#71857A", fontSize: 10, lineHeight: 15, marginTop: 12 },
  presenceVisual: { height: 190, alignItems: "center", justifyContent: "center" },
  presenceRing: { width: 138, height: 138, borderRadius: 70, borderWidth: 1, borderColor: "rgba(143,214,174,0.35)", backgroundColor: "rgba(143,214,174,0.06)", alignItems: "center", justifyContent: "center" },
  presenceCore: { width: 104, height: 104, borderRadius: 54, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center", shadowColor: "#000000", shadowOpacity: 0.4, shadowRadius: 24, elevation: 2 },
  presenceGlyph: { color: "#8FD6AE", fontSize: 36, fontWeight: "300" },
  presenceCaption: { color: "#8CA294", fontSize: 9, letterSpacing: 1.8, marginTop: 10 },
  settingsCard: { backgroundColor: "rgba(255,255,255,0.04)", borderRadius: 20, paddingHorizontal: 15, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  settingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" },
  settingLast: { borderBottomWidth: 0 },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { color: "#EDF3EE", fontSize: 13, fontWeight: "500" },
  settingSub: { color: "#8CA294", fontSize: 11, lineHeight: 15, marginTop: 4 },
  privacyCard: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  privacyTitle: { color: "#DCE8DC", fontSize: 13, fontWeight: "600" },
  roomIntro: { marginTop: 23, marginBottom: 9, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  roomIntroTitle: { color: "#7FB08A", fontSize: 10, letterSpacing: 1.5, fontWeight: "700" },
  roomIntroSub: { color: "#8CA294", fontSize: 10 },
  roomsCard: { paddingHorizontal: 15, backgroundColor: "rgba(255,255,255,0.04)", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  roomBlock: { borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" },
  roomBlockLast: { borderBottomWidth: 0 },
  roomRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: 12 },
  roomMark: { width: 7, height: 35, borderRadius: 5, opacity: 0.9 },
  roomCopy: { flex: 1 },
  roomChevron: { color: "#8FD6AE", fontSize: 19, paddingHorizontal: 5 },
  roomDetail: { paddingLeft: 19, paddingRight: 8, paddingBottom: 14 },
  roomDescription: { color: "#9DB4A6", fontSize: 12, lineHeight: 17 },
  roomState: { color: "#71857A", fontSize: 9, letterSpacing: 1.1, marginTop: 9 },
  footer: { color: "#5F7263", fontSize: 9, letterSpacing: 1.3, textAlign: "center", marginTop: 24, marginBottom: 7 },
  bottomBar: { height: 43, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.09)", backgroundColor: "rgba(255,255,255,0.03)" },
  bottomLabel: { color: "#8FD6AE", fontSize: 16, fontWeight: "300" },
  bottomCaption: { color: "#8CA294", fontSize: 10, marginLeft: 9, letterSpacing: 0.4, flex: 1 },
  bottomIndicator: { width: 34, height: 3, borderRadius: 3, backgroundColor: "rgba(143,214,174,0.4)" },
});

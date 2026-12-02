import React, { useMemo, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { C, F, GUTTER, type Mood } from "../theme/tokens";
import { EcosystemMap } from "../components/EcosystemMap";
import { FractalRegion } from "../components/FractalRegion";
import { allConcepts, findConcept, findConceptTrail, REGIONS, type Concept, type Region } from "../data/ecosystem";
import { Eyebrow, Glass, Headline, Icon, Meter, Pill, PreviewTag, SectionHead, Stat, T, Tap, s } from "../ui/kit";
import { Fractal, ITERATIONS, POWER } from "../fractal/Fractal";
import { useHouse } from "../link/house";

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

/** Sample points for the preview: her real tree answers only through the connected house. */
function treePoints(asked: string) {
  if (asked === "\u0000you") {
    return [
      { address: "her / you / voice", label: "How you phrase a thank-you", firm: 0.92, from: "night 201 · 14 of your drafts and finals" },
      { address: "her / you / years", label: "Your years, by season", firm: 0.81, from: "night 176 · your corpus, year by year" },
    ];
  }
  const slug = asked.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "point";
  return [
    { address: `her / ${slug}`, label: `Nearest to “${asked}”`, firm: 0.74, from: "night 188 · three library pages" },
    { address: `her / ${slug} / beside`, label: "A branch beside it", firm: 0.52, from: "night 203 · one page, one conversation" },
  ];
}

export function Mind({ mood }: { mood: Mood }) {
  const { house } = useHouse();
  const [regionId, setRegionId] = useState("mind");
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [depth, setDepth] = useState(4);
  const [stage, setStage] = useState(0);
  const [ask, setAsk] = useState("");
  const [asked, setAsked] = useState("");

  const region = REGIONS.find(item => item.id === regionId) ?? REGIONS[0];
  const selectedConcept = conceptId ? findConcept(region, conceptId) ?? null : null;
  const selectedTrail = conceptId ? findConceptTrail(region, conceptId) ?? [] : [];
  const concepts = useMemo(() => allConcepts(), []);
  const matching = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return [];
    return concepts
      .map(item => {
        const label = item.label.toLocaleLowerCase();
        const description = item.description.toLocaleLowerCase();
        const score = label === query ? 0 : label.startsWith(query) ? 1 : label.includes(query) ? 2 : description.includes(query) ? 3 : -1;
        return { item, score };
      })
      .filter(r => r.score >= 0)
      .sort((a, b) => a.score - b.score || a.item.label.localeCompare(b.item.label))
      .map(r => r.item);
  }, [concepts, search]);
  const results = matching.slice(0, 8);

  const chooseRegion = (id: string) => { setRegionId(id); setConceptId(null); };
  const chooseConcept = (id: string, nextRegion = regionId) => {
    if (nextRegion !== regionId) setRegionId(nextRegion);
    setConceptId(id);
    setSearch("");
  };
  const goUp = () => { if (conceptId) setConceptId(parentOf(region, conceptId)?.id ?? null); };
  const branches = selectedConcept?.children ?? region.concepts;

  return (
    <View>
      <Eyebrow>The living atlas</Eyebrow>
      <Headline parts={["Explore the ", { i: "shape" }, "\nof what connects."]} size={38} style={{ marginTop: 8 }} />
      <Text style={[T.body, { marginTop: 12 }]}>A navigable universe of ideas. Follow a thread, unfold a region, and discover what sits beneath it.</Text>
      <Text style={[T.mono, { marginTop: 10, color: mood.accent }]}>{mood.greeting.toUpperCase()} · {mood.note.toUpperCase()}</Text>

      <Glass style={{ marginTop: GUTTER }} padded={false} inner={{ padding: 16 }}>
        <SectionHead eyebrow="Her tree, live" title="Her fractal" right={<PreviewTag label="Sample" />} />
        <View style={styles.stage} onLayout={e => setStage(Math.round(e.nativeEvent.layout.width))}>
          {stage > 0 && (
            <Fractal size={stage} power={POWER[region.form]} iterations={ITERATIONS[depth]} spin={!house.override.stopped && !house.override.paused}
              label={`Her fractal for ${region.label}, power ${POWER[region.form]}, depth ${depth}`}
              fallback={<View style={{ padding: 12 }}><FractalRegion region={region} selected={conceptId === null} depth={depth} onPress={() => setConceptId(null)} /></View>} />
          )}
          <View style={styles.stageTop} pointerEvents="none">
            <Text style={[T.mono, { color: C.inkSoft }]}>POWER {POWER[region.form]} · DEPTH {depth}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: region.color }} />
              <Text style={[T.mono, { color: C.inkSoft }]}>{region.label.toUpperCase()}</Text>
            </View>
          </View>
          <Text style={[T.mono, styles.stageHint]} pointerEvents="none">DRAG TO TURN</Text>
        </View>
        <View style={[s.rowBetween, { marginTop: 12 }]}>
          <Text style={T.small}>Each region grows at its own power. Depth grows it from seed to floret.</Text>
          <View style={styles.depth}>
            <Tap onPress={() => setDepth(v => Math.max(1, v - 1))} disabled={depth === 1} label="Decrease fractal depth" style={styles.depthBtn}><Icon g={{ f: "minus" }} size={14} /></Tap>
            <Text style={[T.numeral, { fontSize: 22, width: 24, textAlign: "center" }]}>{depth}</Text>
            <Tap onPress={() => setDepth(v => Math.min(4, v + 1))} disabled={depth === 4} label="Increase fractal depth" style={styles.depthBtn}><Icon g={{ f: "plus" }} size={14} /></Tap>
          </View>
        </View>
        <View style={styles.regions} accessibilityRole="tablist">
          {REGIONS.map(item => (
            <Pill key={item.id} label={item.label} dot={item.color} active={regionId === item.id} onPress={() => chooseRegion(item.id)} />
          ))}
        </View>
        <View style={[styles.grid, { marginTop: 8 }]}>
          <View style={styles.cell}><Stat value={house.tree.points.toLocaleString()} label="Points" size={30} /></View>
          <View style={styles.cell}><Stat value={`${(house.tree.reach * 100).toFixed(1)}%`} label="Reachable" size={30} /></View>
          <View style={styles.cell}><Stat value={house.tree.library.toLocaleString()} label="Library pages" size={30} /></View>
          <View style={styles.cell}><Stat value={String(house.tree.recipes)} label="Recipes" size={30} /></View>
        </View>
        <Text style={[T.small, { marginTop: 4 }]}>{house.tree.waiting} things wait in quarantine for her night. Her atlas finds by meaning in about a millisecond at every size measured.</Text>
      </Glass>

      <Glass style={{ marginTop: GUTTER }} tone="her">
        <SectionHead eyebrow="Ask her tree" title="Where she holds it" right={<PreviewTag label="Sample" />} />
        <View style={[styles.search, { marginTop: 0 }]}>
          <Icon g={{ m: "pine-tree" }} size={18} color={C.her} />
          <TextInput value={ask} onChangeText={setAsk} placeholder="What does she know about…" placeholderTextColor={C.faint}
            style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => { setAsked(ask.trim()); Keyboard.dismiss(); }}
            accessibilityLabel="Ask her tree" />
          <Tap onPress={() => { setAsked(ask.trim()); Keyboard.dismiss(); }} disabled={!ask.trim()} label="Ask"><Icon g={{ f: "arrow-right" }} size={18} color={C.accent} /></Tap>
        </View>
        <View style={{ flexDirection: "row", marginTop: 10 }}>
          <Pill label="Show me in her tree" glyph={{ m: "account-heart-outline" }} active={asked === "\u0000you"} onPress={() => { setAsk(""); setAsked("\u0000you"); }} />
        </View>
        {asked ? treePoints(asked).map((p, i, all) => (
          <View key={p.address} style={[styles.point, i === all.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={T.mono}>{p.address.toUpperCase()}</Text>
            <Text style={[T.label, { marginTop: 4, marginBottom: 10 }]}>{p.label}</Text>
            <Meter value={p.firm} label="How firmly she holds it" valueLabel={`${Math.round(p.firm * 100)}%`} color={mood.accent} />
            <Text style={[T.small, { marginTop: 8 }]}>From {p.from}</Text>
          </View>
        )) : (
          <Text style={[T.small, { marginTop: 12 }]}>Each point is walked back to the nights and pages it came from, with how firmly she holds it. Looking changes nothing.</Text>
        )}
        {!!asked && <Text style={[T.small, { marginTop: 10 }]}>Sample points. Her real tree answers when the house is connected.</Text>}
      </Glass>


      <Glass style={{ marginTop: GUTTER }}>
        <SectionHead eyebrow="Relationship map" title="Follow the threads" />
        <EcosystemMap region={region} rootLabel={selectedConcept?.label ?? region.label} children={branches} depth={2} onSelect={id => chooseConcept(id)} />
        <View style={[s.rowBetween, { marginTop: 8, justifyContent: "flex-start", gap: 8 }]}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: region.color }} />
          <Text style={T.small}>Relationship map · 2 visible concept levels</Text>
        </View>
      </Glass>

      <Glass style={{ marginTop: GUTTER }} tone="her">
        <View style={s.rowBetween}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Eyebrow color={C.her}>{selectedConcept ? "Selected concept" : "Selected region"}</Eyebrow>
            <Text style={[T.display, { fontSize: 28, marginTop: 4 }]}>{selectedConcept?.label ?? region.label}</Text>
          </View>
          {conceptId && <Tap onPress={goUp} label="Go up one concept level" style={styles.up}><Icon g={{ f: "arrow-up" }} size={14} /><Text style={[T.mono, { color: C.ink, marginLeft: 6 }]}>UP</Text></Tap>}
        </View>
        <Text style={[T.light, { fontSize: 17, lineHeight: 24, marginTop: 8, color: C.inkSoft }]}>{selectedConcept ? selectedConcept.description : region.subtitle}</Text>
        {selectedConcept && (
          <View style={styles.crumbs}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Return to ${region.label}`} onPress={() => setConceptId(null)}><Text style={styles.crumb}>{region.label}</Text></Pressable>
            {selectedTrail.map((item, i) => (
              <React.Fragment key={item.id}>
                <Text style={styles.crumbSep}>›</Text>
                {i === selectedTrail.length - 1
                  ? <Text numberOfLines={1} style={[styles.crumb, { color: C.ink }]}>{item.label}</Text>
                  : <Pressable accessibilityRole="button" accessibilityLabel={`Go to ${item.label}`} onPress={() => setConceptId(item.id)}><Text style={styles.crumb}>{item.label}</Text></Pressable>}
              </React.Fragment>
            ))}
          </View>
        )}
        {!selectedConcept && <Text style={[T.body, { marginTop: 8 }]}>{region.description}</Text>}
        <View style={[s.rowBetween, { marginTop: 16, marginBottom: 10 }]}>
          <Eyebrow color={C.muted}>{selectedConcept ? "Sub-branches" : "Open a branch"}</Eyebrow>
          <Text style={T.mono}>{branches.length} PATHS</Text>
        </View>
        <View style={styles.wrap}>
          {branches.map(child => <Pill key={child.id} label={child.label} active={child.id === conceptId} onPress={() => chooseConcept(child.id)} />)}
        </View>
        {selectedConcept && selectedConcept.children.length === 0 && <Text style={[T.small, { marginTop: 10 }]}>This is a leaf in the current map. Go up one level to keep exploring.</Text>}
        <Eyebrow color={C.muted} style={{ marginTop: 18, marginBottom: 10 }}>Connected regions</Eyebrow>
        <View style={styles.wrap}>
          {region.connections.map(id => {
            const connected = REGIONS.find(item => item.id === id)!;
            return <Pill key={id} label={connected.label} dot={connected.color} onPress={() => chooseRegion(id)} />;
          })}
        </View>
      </Glass>

      <Glass style={{ marginTop: GUTTER }}>
        <Eyebrow>Find a thread</Eyebrow>
        <View style={styles.search}>
          <Icon g={{ f: "search" }} size={17} color={C.muted} />
          <TextInput value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} placeholder="Search concepts across the atlas…"
            placeholderTextColor={C.faint} style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()}
            accessibilityLabel="Search concepts across the atlas" />
          {!!search && <Tap onPress={() => setSearch("")} label="Clear atlas search"><Icon g={{ f: "x" }} size={16} color={C.muted} /></Tap>}
        </View>
        {search.trim().length > 0 && (
          <View style={{ marginTop: 10 }}>
            {results.length > 0 && <Text style={[T.mono, { marginBottom: 6 }]}>SHOWING {results.length} OF {matching.length}</Text>}
            {results.length === 0 ? <Text style={T.small}>No matching concepts found across the atlas.</Text> : results.map(r => {
              const home = REGIONS.find(item => item.id === r.regionId)!;
              return (
                <Tap key={r.id} onPress={() => chooseConcept(r.id, r.regionId)} label={`Open ${r.label} in ${home.label}`} style={styles.result}>
                  <View style={{ width: 4, alignSelf: "stretch", borderRadius: 2, backgroundColor: home.color, marginRight: 12 }} />
                  <View style={{ flex: 1 }}><Text style={T.label}>{r.label}</Text><Text numberOfLines={2} style={T.small}>{home.label} · {r.description}</Text></View>
                  <Icon g={{ f: "arrow-up-right" }} size={16} color={C.accent} />
                </Tap>
              );
            })}
          </View>
        )}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", marginTop: 4 },
  stage: { marginTop: 4, aspectRatio: 1, borderRadius: 18, overflow: "hidden", backgroundColor: "#0B0B0C", borderWidth: 1, borderColor: C.hairline },
  stageTop: { position: "absolute", top: 12, left: 14, right: 14, flexDirection: "row", justifyContent: "space-between" },
  stageHint: { position: "absolute", bottom: 12, left: 0, right: 0, textAlign: "center", color: C.faint },
  cell: { width: "50%", paddingVertical: 10 },
  depth: { flexDirection: "row", alignItems: "center", gap: 4 },
  depthBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center",
              backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.hairlineStrong },
  regions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  up: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
        borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.05)" },
  crumbs: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginTop: 10 },
  crumb: { fontFamily: F.semibold, fontSize: 12.5, color: C.accent },
  crumbSep: { color: C.faint, marginHorizontal: 6 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  search: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10, borderRadius: 999, borderWidth: 1,
            borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.04)", paddingHorizontal: 14, minHeight: 46 },
  searchInput: { flex: 1, color: C.ink, fontFamily: F.body, fontSize: 15, paddingVertical: 10 },
  point: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairlineStrong, marginTop: 6 },
  result: { flexDirection: "row", alignItems: "center", paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairlineStrong },
});

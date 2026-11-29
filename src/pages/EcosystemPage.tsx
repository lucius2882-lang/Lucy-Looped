import { useMemo, useRef, useState, type ComponentRef } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SurfaceText as Text } from "../components/SurfaceText";
import { AtlasMap } from "../components/AtlasMap";
import { LucyBubble } from "../components/LucyBubble";
import { Chip, Eyebrow, PageScroll } from "../components/primitives";
import { GlassPanel } from "../components/Glass";
import { allConcepts, findConcept, findConceptTrail, REGIONS } from "../data/ecosystem";
import { BODY_FONT, glass, ink, radius } from "../theme";
import type { LucyMood } from "../types";
import type { Animated } from "react-native";

const REGION_NAMES: Record<string, string> = {
  mind: "Mind", world: "World", creation: "Creation", identity: "Identity", knowledge: "Knowledge",
};

/**
 * Ecosystem: the Living Atlas. This page has NO top header bar — it
 * opens straight on its masthead, composed as she drew it: her bubble
 * at top-left, container-sized, beside the ECOSYSTEM eyebrow, the
 * Living Atlas title in the recessed header face, and the one regions line.
 * She is the page's single Lucy, and tapping her starts a call.
 *
 * Below the masthead floats the atlas itself: her brain big at the
 * center of the seeded web, ringed by its region labels, with the
 * depth toolbar in glass and the search pill beneath.
 */
export function EcosystemPage({ mood, pulse, onCallLucy }: {
  mood: LucyMood;
  pulse: Animated.Value;
  onCallLucy: () => void;
}) {
  const [regionId, setRegionId] = useState("mind");
  const [focused, setFocused] = useState(false);
  const [conceptId, setConceptId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [depth, setDepth] = useState(1);
  const [seed] = useState(() => Math.random());
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const region = REGIONS.find(item => item.id === regionId) ?? REGIONS[0];
  const selectedConcept = conceptId ? findConcept(region, conceptId) ?? null : null;
  const selectedTrail = conceptId ? findConceptTrail(region, conceptId) ?? [] : [];
  const branches = selectedConcept?.children ?? region.concepts;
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
      .filter(result => result.score >= 0)
      .sort((left, right) => left.score - right.score || left.item.label.localeCompare(right.item.label))
      .map(result => result.item);
  }, [concepts, search]);
  const results = matching.slice(0, 8);

  const chooseRegion = (id: string) => {
    setFocused(true);
    setRegionId(id);
    setConceptId(null);
  };
  const chooseConcept = (id: string, nextRegionId = regionId) => {
    setFocused(true);
    if (nextRegionId !== regionId) setRegionId(nextRegionId);
    setConceptId(id);
    setSearch("");
  };
  const goUp = () => setConceptId(selectedTrail[selectedTrail.length - 2]?.id ?? null);
  const toOverview = () => { setFocused(false); setConceptId(null); };

  return (
    <PageScroll ref={scroll}>
      <View style={styles.mastheadRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Call Lucy"
          onPress={onCallLucy}
          style={({ pressed }) => [styles.mastheadBubble, pressed && styles.pressed]}
        >
          <LucyBubble pulse={pulse} {...mood} />
        </Pressable>
        <View style={styles.mastheadCopy}>
          <Eyebrow>Ecosystem</Eyebrow>
          <Text accessibilityRole="header" style={styles.title}>Living Atlas</Text>
          <Text style={styles.metric}>
            {focused ? (REGION_NAMES[region.id] ?? region.label) : `${REGIONS.length} regions · ${concepts.length} concepts`}
          </Text>
        </View>
      </View>

      <GlassPanel radius={radius.md} intensity={42} style={styles.toolbar} contentStyle={styles.toolbarContent}>
        {focused ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back to atlas overview" onPress={toOverview} style={styles.toolbarBack}>
            <Text style={styles.backText}>‹ All regions</Text>
          </Pressable>
        ) : (
          <Text style={styles.toolbarNote}>Her mind, mapped live</Text>
        )}
        <View style={styles.depthControl}>
          <Text subhead style={styles.depthLabel}>Depth</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Decrease map depth" accessibilityState={{ disabled: depth === 1 }} disabled={depth === 1}
            onPress={() => setDepth(value => Math.max(1, value - 1))} style={[styles.depthButton, depth === 1 && styles.disabled]}>
            <Text style={styles.depthGlyph}>−</Text>
          </Pressable>
          <Text subhead style={styles.depthValue}>{depth}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Increase map depth" accessibilityState={{ disabled: depth === 4 }} disabled={depth === 4}
            onPress={() => setDepth(value => Math.min(4, value + 1))} style={[styles.depthButton, depth === 4 && styles.disabled]}>
            <Text style={styles.depthGlyph}>+</Text>
          </Pressable>
        </View>
      </GlassPanel>

      {selectedConcept && (
        <View style={styles.breadcrumbs}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go up one concept level" onPress={goUp} style={styles.crumbButton}>
            <Text style={styles.backText}>‹ Back</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Return to ${region.label}`} onPress={() => setConceptId(null)} style={styles.crumbLink}>
            <Text subhead style={styles.crumbText}>{REGION_NAMES[region.id] ?? region.label}</Text>
          </Pressable>
          {selectedTrail.slice(0, -1).map(item => (
            <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Go to ${item.label}`} onPress={() => setConceptId(item.id)} style={styles.crumbLink}>
              <Text subhead style={styles.crumbText}>› {item.label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <AtlasMap
        focusId={focused ? selectedConcept?.id ?? region.id : undefined}
        depth={depth}
        seed={seed}
        reducedMotion={mood.reducedMotion}
        onSelect={(id, owner) => id === owner ? chooseRegion(id) : chooseConcept(id, owner)}
      />

      <GlassPanel radius={radius.md} intensity={42} style={styles.searchCard} contentStyle={styles.searchCardContent}>
        <View style={styles.searchRow}>
          <Text style={styles.searchGlyph}>⌕</Text>
          <TextInput
            accessibilityLabel="Search concepts across the atlas"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Search the atlas"
            keyboardAppearance="dark"
            placeholderTextColor={ink.muted}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={() => Keyboard.dismiss()}
          />
          {!!search && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear atlas search" hitSlop={8} onPress={() => setSearch("")} style={styles.clear}>
              <Text style={styles.clearGlyph}>×</Text>
            </Pressable>
          )}
        </View>
        {search.trim().length > 0 && (
          <View style={styles.results}>
            {results.length > 0 && <Text style={styles.resultSummary}>Showing {results.length} of {matching.length} matches</Text>}
            {results.length === 0 ? (
              <Text style={styles.noResults}>No matching concepts found across the atlas.</Text>
            ) : results.map(result => {
              const parentRegion = REGIONS.find(item => item.id === result.regionId)!;
              return (
                <Pressable
                  key={result.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${result.label} in ${parentRegion.label}`}
                  onPress={() => { chooseConcept(result.id, result.regionId); Keyboard.dismiss(); scroll.current?.scrollTo({ y: 0 }); }}
                  style={styles.resultRow}
                >
                  <View style={[styles.resultMark, { backgroundColor: parentRegion.color }]} />
                  <View style={{ flex: 1 }}>
                    <Text subhead style={styles.resultTitle}>{result.label}</Text>
                    <Text numberOfLines={2} style={styles.resultMeta}>{parentRegion.label} · {result.description}</Text>
                  </View>
                  <Text style={styles.arrow}>↗</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </GlassPanel>

      {focused && (
        <GlassPanel radius={radius.md} intensity={46} style={styles.detailCard} contentStyle={styles.detailCardContent}>
          <Eyebrow>{selectedConcept ? "Concept" : "Region"}</Eyebrow>
          <Text accessibilityRole="header" style={styles.detailTitle}>{selectedConcept?.label ?? region.label}</Text>
          <Text style={styles.detailBody}>{selectedConcept ? selectedConcept.description : region.description}</Text>
          {branches.length > 0 ? (
            <>
              <Text subhead style={styles.branchHeading}>{selectedConcept ? "Sub-branches" : "Explore a branch"}</Text>
              <View style={styles.branchWrap}>
                {branches.map(child => <Chip key={child.id} label={child.label} onPress={() => chooseConcept(child.id)} />)}
              </View>
            </>
          ) : (
            <Text style={styles.leafNote}>End of this branch</Text>
          )}
          <View style={styles.connectionArea}>
            <Text subhead style={styles.branchHeading}>Connected regions</Text>
            <View style={styles.branchWrap}>
              {region.connections.map(id => {
                const connected = REGIONS.find(item => item.id === id)!;
                return <Chip key={id} label={connected.label} onPress={() => { chooseRegion(id); scroll.current?.scrollTo({ y: 0 }); }} />;
              })}
            </View>
          </View>
        </GlassPanel>
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  mastheadRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 2, marginBottom: 10 },
  // Her masthead bubble is container-sized: a square share of the
  // masthead row, and Lucy measures it and fills it herself.
  mastheadBubble: { width: "26%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  mastheadCopy: { flex: 1, minWidth: 0 },
  title: { color: ink.display, fontWeight: "700", fontSize: 32, letterSpacing: -0.55, flexShrink: 1, marginRight: 6 },
  metric: { color: ink.body, fontSize: 13, fontWeight: "500", marginTop: 3 },
  toolbar: { marginBottom: 8 },
  toolbarContent: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 10, paddingVertical: 2,
  },
  toolbarBack: { minHeight: 40, justifyContent: "center" },
  toolbarNote: { color: ink.body, fontSize: 14, fontWeight: "600" },
  backText: { color: ink.accent, fontSize: 14, fontWeight: "600" },
  depthControl: { flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 0 },
  depthLabel: { color: ink.body, fontSize: 14, fontWeight: "600", marginRight: 3 },
  depthButton: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  depthGlyph: { color: ink.accent, fontSize: 18, lineHeight: 28, width: 30, textAlign: "center" },
  depthValue: { color: ink.primary, fontSize: 16, fontWeight: "700", minWidth: 10, textAlign: "center" },
  disabled: { opacity: 0.38 },
  breadcrumbs: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 6, paddingHorizontal: 3, paddingBottom: 6 },
  crumbButton: { minHeight: 44, paddingHorizontal: 9, justifyContent: "center" },
  crumbLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 5 },
  crumbText: { color: ink.body, fontSize: 13 },
  searchCard: { marginTop: 10 },
  searchCardContent: { paddingHorizontal: 9 },
  searchRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 2, minHeight: 48 },
  searchGlyph: { color: ink.accent, fontSize: 22, marginRight: 8 },
  searchInput: { flex: 1, color: ink.primary, fontFamily: BODY_FONT, fontSize: 18, paddingVertical: 10 },
  clear: { minWidth: 40, minHeight: 44, alignItems: "center", justifyContent: "center" },
  clearGlyph: { color: ink.body, fontSize: 22 },
  results: { paddingHorizontal: 12, paddingBottom: 5 },
  resultSummary: { color: ink.body, fontSize: 15, paddingVertical: 5 },
  resultRow: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: glass.edge,
  },
  resultMark: { width: 4, height: 28, borderRadius: 2 },
  resultTitle: { color: ink.primary, fontSize: 14, fontWeight: "600" },
  resultMeta: { color: ink.body, fontSize: 15, lineHeight: 17, marginTop: 3 },
  noResults: { color: ink.body, fontSize: 16, paddingVertical: 12 },
  arrow: { color: ink.accent, fontSize: 17 },
  detailCard: { marginTop: 17 },
  detailCardContent: { paddingHorizontal: 14, paddingVertical: 12 },
  detailTitle: { color: ink.primary, fontSize: 28, letterSpacing: -0.25, marginTop: 5, fontWeight: "700" },
  detailBody: { color: ink.body, fontSize: 18, lineHeight: 24, marginTop: 6 },
  branchHeading: { color: ink.accent, fontSize: 16, marginTop: 12, marginBottom: 7, fontWeight: "700" },
  branchWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  leafNote: { color: ink.body, fontSize: 16, marginTop: 11 },
  connectionArea: { borderTopWidth: 1, borderTopColor: glass.edge, marginTop: 14 },
  pressed: { opacity: 0.72 },
});

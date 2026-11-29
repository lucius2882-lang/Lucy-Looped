import { StyleSheet, View } from "react-native";
import { SurfaceText as Text } from "../components/SurfaceText";
import { Eyebrow, GlassCard, Icon, PageScroll } from "../components/primitives";
import { glass, ink } from "../theme";

const ROOM_ICONS: Record<string, string> = {
  library: "M10 5 C7.5 3.5 5 3.5 2.5 4.5 V15 C5 14 7.5 14 10 15.5 C12.5 14 15 14 17.5 15 V4.5 C15 3.5 12.5 3.5 10 5 Z M10 5 V15.5",
  gym: "M3.5 8 V12 M6 6 V14 M6 10 H14 M14 6 V14 M16.5 8 V12",
  theater: "M3 4 H17 V16 H3 Z M8 7 L13 10 L8 13 Z",
  workshop: "M3 15 L12 6 M10 4 L14 2 L17 5 L15 9 L12 6 M3 15 L5 17 L9 13",
  swarm: "M10 3 L4 8 L6 15 L14 15 L16 8 Z M10 3 V10 M4 8 L10 10 L16 8 M6 15 L10 10 L14 15",
  guardhouse: "M10 2 L17 5 V10 C17 14 13 17 10 18 C7 17 3 14 3 10 V5 Z M7 10 L9 12 L13 8",
};

const ROOMS = [
  { id: "library", name: "Library", verbs: "Collect · connect · retrieve", description: "A quiet architecture for references, ideas, source material, and the threads that join them." },
  { id: "gym", name: "Gym", verbs: "Train · practice · refine", description: "A place for deliberate practice, repetition, skill-building, and measuring progress." },
  { id: "theater", name: "Theater", verbs: "Imagine · experience · play", description: "A space for simulation, storytelling, immersive experiences, and trying possibilities safely." },
  { id: "workshop", name: "Workshop", verbs: "Build · test · iterate", description: "A practical environment for making things, prototyping, debugging, and improving artifacts." },
  { id: "swarm", name: "Swarm", verbs: "Coordinate · distribute · observe", description: "A future coordination surface for independent agents and collaborative processes. Not connected in this shell." },
  { id: "guardhouse", name: "Guardhouse", verbs: "Protect · verify · govern", description: "A future oversight surface for permissions, boundaries, auditing, and deliberate authorization." },
] as const;

/**
 * Controls. This page is named for the control room, and it carries
 * the foundation-class gravity of the house: Pause, Stop and Hold
 * are the foundation the whole house stands on. This shell stays
 * honest about what it does — the controls that act live where they
 * act (every sense stops at its own switch; her voice stops at the
 * rail) — and the rooms below are the doors of the house, each in
 * its own glass card with its medallion.
 */
export function ControlsPage() {
  return (
    <PageScroll>
      <Eyebrow>Controls</Eyebrow>
      <Text accessibilityRole="header" serif style={styles.hero}>Rooms</Text>

      <GlassCard style={styles.foundation}>
        <Text serif style={styles.foundationTitle}>Pause · Stop · Hold</Text>
        <Text style={styles.foundationBody}>
          The controls are the foundation of this house, not a feature of it. In this shell they live where they
          act: every sense stops at its own switch on Presence, her voice stops at the rail in Chat, and a call
          ends at End call. Nothing here pretends to wiring it does not have.
        </Text>
      </GlassCard>

      {ROOMS.map(room => (
        <GlassCard key={room.id} style={styles.room}>
          <View style={styles.roomHead}>
            <View style={styles.medallion}>
              <Icon d={ROOM_ICONS[room.id]} size={27} color={ink.accent} width={1.25} />
            </View>
            <View style={styles.roomTitles}>
              <Text serif style={styles.roomName}>{room.name}</Text>
              <Text style={styles.roomVerbs}>{room.verbs}</Text>
            </View>
          </View>
          <Text style={styles.roomBody}>{room.description}</Text>
        </GlassCard>
      ))}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  hero: { color: ink.display, fontSize: 38, fontWeight: "700", letterSpacing: -0.55, marginTop: 4, marginBottom: 14 },
  foundation: { marginBottom: 16, borderColor: glass.edgeBright },
  foundationTitle: { color: ink.accent, fontSize: 19, fontWeight: "700" },
  foundationBody: { color: ink.body, fontSize: 15.5, lineHeight: 22, marginTop: 6 },
  room: { marginBottom: 12 },
  roomHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  medallion: {
    width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center",
    backgroundColor: glass.fillSoft, borderWidth: 1, borderColor: glass.edgeBright,
  },
  roomTitles: { flex: 1, minWidth: 0 },
  roomName: { color: ink.primary, fontSize: 20, fontWeight: "700" },
  roomVerbs: { color: ink.muted, fontSize: 13, marginTop: 1 },
  roomBody: { color: ink.body, fontSize: 15.5, lineHeight: 22, marginTop: 10 },
});

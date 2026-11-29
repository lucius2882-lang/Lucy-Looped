import { useEffect, useState } from "react";
import { StyleSheet, Switch, TextInput, View } from "react-native";
import { SurfaceText as Text } from "../components/SurfaceText";
import { Eyebrow, GlassButton, GlassCard, Icon, PageScroll } from "../components/primitives";
import { GlassPanel } from "../components/Glass";
import { hasKillPasscode, setKillPasscode, verifyKillPasscode } from "../data/killPasscode";
import { BODY_FONT, glass, ink, layout, radius } from "../theme";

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
 * Controls. This page carries NO Lucy — no wordmark, no bubble, no
 * header (v25, her word: "Remove the Lucy text and Lucy bubble.
 * Fit all boxes to the top"). The CONTROL eyebrow and the Rooms
 * title open the page and the room boxes pack straight up to the
 * top. The old Pause · Stop · Hold foundation card is gone.
 *
 * What this page holds instead, fixed at its foot above the dock,
 * are the two MASTER SWITCHES — real switches wired to the shell's
 * live state in App, not decoration:
 * - PAUSE halts everything live: speech stops, every sense stops,
 *   no call can start. Flip it back and the house resumes.
 * - KILL SWITCH is the full stop: speech silenced, any live call
 *   ended, presence deactivated, recording and cameras off, the
 *   face stilled — and it stays killed until she flips it back
 *   herself. Nothing in the app can lift it.
 *
 * Under each switch, the founding three words — Requested ·
 * Observed · Failed: the switch shows what her hand asked; the
 * line beneath reports what the house observed, from the pages'
 * own true-state reports. A stop is only ever claimed when every
 * subsystem has been observed stopped; anything still live is
 * named as a failure, in the open.
 */
type MasterStatus = { state: "off" | "stopping" | "stopped" | "failed"; failures: string[] };

const statusLine = (status: MasterStatus, stoppedWord: string) => {
  if (status.state === "stopped") return `Requested · Observed · ${stoppedWord}`;
  if (status.state === "stopping") return "Requested · Stopping…";
  if (status.state === "failed") return `Failed: ${status.failures.join(", ")} still live.`;
  return "";
};

export function ControlsPage({ paused, killed, onPauseChange, onKillChange, pauseStatus, killStatus }: {
  paused: boolean;
  killed: boolean;
  onPauseChange: (next: boolean) => void;
  onKillChange: (next: boolean) => void;
  pauseStatus: MasterStatus;
  killStatus: MasterStatus;
}) {
  // THE PASSCODE GATE (v25, her word: "Needs a passcode to flip
  // kill switch"). The pause stays instant — it is the quick hand.
  // The kill is guarded: flipping it in EITHER direction asks for
  // her passcode first, and a wrong code changes nothing. Until a
  // passcode exists, flipping the switch opens the set step
  // instead (entered twice); completing the set throws the switch
  // she asked for. The code is stored on-device only, as a salted
  // iterated hash — see src/data/killPasscode.ts.
  const [passcodeSet, setPasscodeSetState] = useState(false);
  const [panel, setPanel] = useState<"none" | "set" | "verify">("none");
  const [code, setCode] = useState("");
  const [codeAgain, setCodeAgain] = useState("");
  const [panelError, setPanelError] = useState("");

  useEffect(() => {
    let live = true;
    void hasKillPasscode().then(found => { if (live) setPasscodeSetState(found); });
    return () => { live = false; };
  }, []);

  const closePanel = () => {
    setPanel("none");
    setCode("");
    setCodeAgain("");
    setPanelError("");
  };

  const requestKillFlip = () => {
    setPanelError("");
    setPanel(passcodeSet ? "verify" : "set");
  };

  const confirmSet = () => {
    if (code.length < 4) { setPanelError("Four characters at least."); return; }
    if (code !== codeAgain) { setPanelError("The two entries do not match. Nothing was set."); return; }
    const target = !killed;
    void setKillPasscode(code).then(() => {
      setPasscodeSetState(true);
      closePanel();
      onKillChange(target);
    });
  };

  const confirmVerify = () => {
    void verifyKillPasscode(code).then(ok => {
      if (!ok) {
        setPanelError("Wrong passcode. Nothing changed.");
        setCode("");
        return;
      }
      const target = !killed;
      closePanel();
      onKillChange(target);
    });
  };
  return (
    <View style={styles.root}>
      <PageScroll style={styles.scroll}>
        <Eyebrow>Controls</Eyebrow>
        <Text accessibilityRole="header" style={styles.hero}>Rooms</Text>

        {ROOMS.map(room => (
          <GlassCard key={room.id} style={styles.room}>
            <View style={styles.roomHead}>
              <View style={styles.medallion}>
                <Icon d={ROOM_ICONS[room.id]} size={27} color={ink.accent} width={1.25} />
              </View>
              <View style={styles.roomTitles}>
                <Text subhead style={styles.roomName}>{room.name}</Text>
                <Text style={styles.roomVerbs}>{room.verbs}</Text>
              </View>
            </View>
            <Text style={styles.roomBody}>{room.description}</Text>
          </GlassCard>
        ))}
        {/* Scroll room so the last room can always travel fully
            clear of the fixed switch bar at the foot. */}
        <View style={styles.scrollSpacer} />
      </PageScroll>

      <View style={styles.switchBar}>
        <GlassPanel radius={radius.lg} intensity={54} contentStyle={styles.switchContent}>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text subhead style={styles.switchLabel}>Pause</Text>
              <Text style={[styles.switchDetail, pauseStatus.state === "failed" && styles.failedDetail]}>
                {paused ? statusLine(pauseStatus, "Suspended.") : "Halts speech and every sense."}
              </Text>
            </View>
            <Switch
              accessibilityLabel="Pause"
              value={paused}
              onValueChange={onPauseChange}
              trackColor={{ false: "rgba(255,255,255,0.16)", true: "rgba(255,255,255,0.34)" }}
              thumbColor={paused ? ink.accent : "#C9CDD2"}
            />
          </View>
          <View style={[styles.switchRow, styles.switchRowDivide]}>
            <View style={styles.switchCopy}>
              <Text subhead style={[styles.switchLabel, styles.killLabel]}>Kill switch</Text>
              <Text style={[styles.switchDetail, killStatus.state === "failed" && styles.failedDetail]}>
                {killed
                  ? statusLine(killStatus, "Stopped. Only your hand lifts this.")
                  : passcodeSet
                    ? "Stops everything. Ends any call. Turns presence off. Guarded by your passcode."
                    : "Stops everything. Set a passcode to arm this switch."}
              </Text>
            </View>
            <Switch
              accessibilityLabel="Kill switch"
              value={killed}
              onValueChange={requestKillFlip}
              trackColor={{ false: "rgba(255,255,255,0.16)", true: "rgba(255,80,80,0.45)" }}
              thumbColor={killed ? "#FF5A5A" : "#C9CDD2"}
            />
          </View>
          {panel !== "none" && (
            <View style={styles.passcodePanel}>
              <Text subhead style={styles.passcodeTitle}>
                {panel === "set" ? "Set the kill passcode" : killed ? "Lift the kill" : "Throw the kill"}
              </Text>
              <Text style={styles.passcodeCopy}>
                {panel === "set"
                  ? "Entered twice, stored on this device only — as a salted hash, never the code itself, never sent anywhere. Setting it throws the switch."
                  : "Your passcode, before anything moves. A wrong code changes nothing."}
              </Text>
              <TextInput
                accessibilityLabel={panel === "set" ? "New kill passcode" : "Kill passcode"}
                value={code}
                onChangeText={setCode}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Passcode"
                placeholderTextColor={ink.muted}
                style={styles.passcodeInput}
              />
              {panel === "set" && (
                <TextInput
                  accessibilityLabel="Repeat kill passcode"
                  value={codeAgain}
                  onChangeText={setCodeAgain}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Repeat passcode"
                  placeholderTextColor={ink.muted}
                  style={styles.passcodeInput}
                />
              )}
              {panelError !== "" && <Text style={styles.passcodeError}>{panelError}</Text>}
              <View style={styles.passcodeButtons}>
                <GlassButton label={panel === "set" ? "Set passcode" : "Confirm"} bright onPress={panel === "set" ? confirmSet : confirmVerify} />
                <GlassButton label="Cancel" onPress={closePanel} />
              </View>
            </View>
          )}
        </GlassPanel>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollSpacer: { height: 176 },
  hero: { color: ink.display, fontSize: 38, fontWeight: "700", letterSpacing: -0.55, marginTop: 4, marginBottom: 14 },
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
  // The master switches ride fixed at the foot of the page, above
  // the floating dock — the dock clearance is carried here so the
  // bar never slides beneath it.
  switchBar: {
    width: "100%", maxWidth: layout.contentMaxWidth, alignSelf: "center",
    paddingHorizontal: layout.contentPadding, paddingBottom: layout.dockClearance, paddingTop: 8,
  },
  switchContent: { paddingHorizontal: 14, paddingVertical: 6 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9 },
  switchRowDivide: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: glass.edge },
  switchCopy: { flex: 1, minWidth: 0 },
  switchLabel: { color: ink.primary, fontSize: 17, fontWeight: "700" },
  killLabel: { color: "#FF8A8A" },
  switchDetail: { color: ink.body, fontSize: 13, lineHeight: 17, marginTop: 1 },
  failedDetail: { color: "#FF8A8A" },
  passcodePanel: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: glass.edge, paddingTop: 12, paddingBottom: 8 },
  passcodeTitle: { color: ink.primary, fontSize: 16, fontWeight: "700" },
  passcodeCopy: { color: ink.body, fontSize: 13, lineHeight: 18, marginTop: 3 },
  passcodeInput: {
    marginTop: 10, minHeight: 46, paddingHorizontal: 12, borderRadius: radius.md,
    backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.edge,
    color: ink.primary, fontFamily: BODY_FONT, fontSize: 17,
  },
  passcodeError: { color: "#FF8A8A", fontSize: 13.5, marginTop: 8 },
  passcodeButtons: { flexDirection: "row", gap: 10, marginTop: 12 },
});

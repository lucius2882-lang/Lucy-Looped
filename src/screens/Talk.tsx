import React, { useEffect, useRef, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C, EMBER, F, GUTTER, MOODS, R, type Mood } from "../theme/tokens";
import { Atmosphere } from "../ui/atmosphere";
import { Lucy, LucyFace } from "../ui/lucy";
import { speechMs } from "../ui/speech";
import { Chip, Eyebrow, Glass, SecondaryButton, PrimaryButton, Headline, Icon, Pill, PreviewTag, Sheet, T, Tap, s } from "../ui/kit";
import { presenceOf, useHouse, type Mode } from "../link/house";

export function Talk({ mood, bottom }: { mood: Mood; bottom: number }) {
  const { house, act } = useHouse();
  const [text, setText] = useState("");
  const [call, setCall] = useState(false);
  const [guestSheet, setGuestSheet] = useState(false);
  const [attach, setAttach] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [fadeTop, setFadeTop] = useState(0);
  const send = () => { const v = text.trim(); if (!v) return; act.say(v); setText(""); };
  const MODES: Array<{ id: Mode; label: string }> = [{ id: "quick", label: "Quick" }, { id: "deep", label: "Deep" }, { id: "speech", label: "Speechwriter" }];
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: GUTTER }} onLayout={e => setFadeTop(e.nativeEvent.layout.height)}>
        <View style={s.rowBetween}>
          <Headline parts={["Talk to ", { i: "her" }, "."]} size={40} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Tap onPress={() => setGuestSheet(true)} label="Guest mode" hint="She will not remember a guest" style={styles.round}>
              <Icon g={{ m: "drama-masks" }} size={20} color={house.guest.active ? C.her : C.inkSoft} />
            </Tap>
            <Tap onPress={() => setCall(true)} label="Call Lucy" feel="press" disabled={house.guest.active}
              hint={house.guest.active ? "Guests can't call" : "Talk with her out loud, hands-free"}>
              <LinearGradient colors={EMBER as unknown as [string, string, ...string[]]} style={[styles.round, s.emberGlow]}>
                <Icon g={{ f: "phone" }} size={19} color={C.accentInk} />
              </LinearGradient>
            </Tap>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          {MODES.map(m => <Pill key={m.id} label={m.label} active={house.mode === m.id} onPress={() => act.setMode(m.id)} />)}
        </View>
        {house.guest.active && (
          <Glass tone="her" style={{ marginTop: 12 }} inner={{ padding: 12 }}>
            <View style={s.rowBetween}>
              <View style={{ flex: 1 }}>
                <Eyebrow color={C.her}>{`Guest mode · code ${house.guest.code ?? ""}`}</Eyebrow>
                <Text style={[T.small, { marginTop: 3 }]}>She will not remember them. Their words are never kept.</Text>
              </View>
              <SecondaryButton small label="End" onPress={act.endGuest} tone={C.her} />
            </View>
          </Glass>
        )}
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: GUTTER, paddingBottom: 18 }}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        <View style={{ alignItems: "center", marginBottom: 14 }}><PreviewTag label="Sample thread · local only" /></View>
        {house.chat.map(m => {
          const draft = m.draft ? house.drafts.find(d => d.id === m.draft) : undefined;
          return (
            <View key={m.id} style={{ marginBottom: 14, alignItems: m.who === "you" ? "flex-end" : "flex-start" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 5 }}>
                {m.who !== "you" && <LucyFace size={18} presence={presenceOf(house)} />}
                <Text style={T.mono}>{m.who === "you" ? "YOU" : "LUCY"} · {m.at}</Text>
              </View>
              {m.who === "you" ? (
                <View style={[styles.bubble, styles.mine]}>
                  <Text style={[T.body, { color: "#141312" }]}>{m.text}</Text>
                </View>
              ) : (
                <Glass tone="her" padded={false} style={{ maxWidth: "88%" }} inner={{ padding: 14 }}>
                  <Text style={[T.body, { color: C.ink }]}>{m.text}</Text>
                </Glass>
              )}
              {draft && (
                <Glass style={{ marginTop: 10, alignSelf: "stretch" }}>
                  <View style={s.rowBetween}>
                    <Chip glyph={{ f: "edit-3" }} label={`DRAFT · ${draft.kind.toUpperCase()}`} color={C.accent} />
                    {draft.state !== "open" && <Chip glyph={{ f: draft.state === "used" ? "check" : "x" }} label={draft.state.toUpperCase()} color={draft.state === "used" ? C.good : C.faint} />}
                  </View>
                  <Text style={[T.light, { fontSize: 19, lineHeight: 27, marginTop: 12 }]}>“{draft.text}”</Text>
                  {draft.state === "open" && (
                    <View style={{ flexDirection: "row", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                      <PrimaryButton small label="Use" glyph={{ f: "check" }} onPress={() => act.draft(draft.id, "used")} />
                      <SecondaryButton small label="Edit" glyph={{ f: "edit-2" }} onPress={() => { setEditing(draft.id); setEditText(draft.text); }} />
                      <SecondaryButton small label="Drop" onPress={() => act.draft(draft.id, "dropped")} />
                    </View>
                  )}
                  <Text style={[T.small, { marginTop: 10 }]}>Your changes teach her how you want a sentence to land.</Text>
                </Glass>
              )}
            </View>
          );
        })}
      </ScrollView>
      <LinearGradient pointerEvents="none" colors={[`${mood.room}EE`, `${mood.room}00`]} style={[styles.fade, { top: fadeTop }]} />

      <View style={[styles.dock, { marginBottom: bottom }]}>
        <Glass padded={false} inner={{ flexDirection: "row", alignItems: "flex-end", padding: 6, gap: 6 }}>
          <Tap onPress={() => setAttach(true)} label="Add to her corpus inbox" style={styles.dockBtn}><Icon g={{ f: "plus" }} size={20} color={C.inkSoft} /></Tap>
          <TextInput value={text} onChangeText={setText} placeholder={house.mode === "speech" ? "What's the occasion?" : "Say something to her…"}
            placeholderTextColor={C.faint} multiline maxLength={4000} accessibilityLabel="Message to Lucy, a local preview"
            style={styles.input} />
          <Tap onPress={send} disabled={!text.trim()} label="Send" feel="press">
            <LinearGradient colors={EMBER as unknown as [string, string, ...string[]]} style={styles.dockSend}>
              <Icon g={{ f: "arrow-up" }} size={20} color={C.accentInk} />
            </LinearGradient>
          </Tap>
        </Glass>
        <Text style={[T.small, { textAlign: "center", marginTop: 6, fontSize: 10.5 }]}>Local preview: nothing you write leaves this phone.</Text>
      </View>

      <Sheet visible={!!editing} onClose={() => setEditing(null)} eyebrow="Edit in place" title="Your words, her draft">
        <TextInput value={editText} onChangeText={setEditText} multiline style={[styles.input, styles.editBox]} accessibilityLabel="Edit the draft" />
        <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
          <PrimaryButton label="Use my version" glyph={{ f: "check" }} onPress={() => { if (editing) act.draft(editing, "used", editText); setEditing(null); }} />
          <SecondaryButton label="Cancel" onPress={() => setEditing(null)} />
        </View>
        <Text style={[T.small, { marginTop: 12 }]}>The draft and your final are kept as a pair: that is how your edits teach her.</Text>
      </Sheet>

      <Sheet visible={attach} onClose={() => setAttach(false)} eyebrow="Your corpus" title="Into her inbox">
        <Text style={T.body}>Your writing, your photos, your voice memos and your exports, into her corpus inbox on the drive. Nothing is uploaded from this preview.</Text>
        {[["image", "A photo or a video", "Your framing is her sight"], ["file-text", "Writing or an export", "Sieved: your turns are yours, a machine's are named context"], ["mic", "A voice memo", "Your sentence formation, never anyone else's"]].map(([g, t, sub]) => (
          <View key={t} style={[s.row]}>
            <View style={s.rowIcon}><Icon g={{ f: g as "image" }} size={17} color={C.accent} /></View>
            <View style={{ flex: 1 }}><Text style={T.label}>{t}</Text><Text style={T.small}>{sub}</Text></View>
          </View>
        ))}
      </Sheet>

      <Sheet visible={guestSheet} onClose={() => setGuestSheet(false)} eyebrow="Guests" title="She will not remember them">
        <Text style={T.body}>A guest talks with her on a code you give them. Their words are never kept; she remembers only that a guest came.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          {house.guest.active
            ? <SecondaryButton label="End guest mode" onPress={() => { act.endGuest(); setGuestSheet(false); }} tone={C.her} />
            : <PrimaryButton label="Start guest mode" glyph={{ m: "drama-masks" }} onPress={() => { act.startGuest(); setGuestSheet(false); }} />}
        </View>
      </Sheet>

      <Call visible={call} onEnd={() => setCall(false)} onlyMyVoice={house.call.onlyMyVoice} cards={house.cards.length} />
    </View>
  );
}

/** What she says on the call preview, in turn. Sample lines: there is no voice, and nothing is heard or sent. */
function callLines(cards: number): string[] {
  return [
    "I'm here, Mother. Take your time.",
    `Last night I read, and I reflected. ${cards === 1 ? "One card is" : `${cards || "No"} cards are`} waiting for your word.`,
    "Everything on this call stays in the house.",
    "Whenever you want me to stop, say so. The Override is yours.",
  ];
}

function Call({ visible, onEnd, onlyMyVoice, cards }: { visible: boolean; onEnd: () => void; onlyMyVoice: boolean; cards: number }) {
  const { height } = useWindowDimensions();
  const lines = callLines(cards);
  const [turn, setTurn] = useState(0);
  const line = lines[turn % lines.length];
  useEffect(() => {
    if (!visible) { setTurn(0); return; }
    const t = setTimeout(() => setTurn(v => v + 1), speechMs(line) + 1700);
    return () => clearTimeout(t);
  }, [visible, turn, line]);
  const [sec, setSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [camera, setCamera] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  useEffect(() => {
    if (!visible) { setSec(0); return; }
    const t = setInterval(() => setSec(v => v + 1), 1000);
    return () => clearInterval(t);
  }, [visible]);
  const mood = MOODS.night;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onEnd} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: mood.roomDeep }}>
        <Atmosphere mood={mood} />
        <View style={styles.callTop}>
          <Eyebrow>Call Lucy</Eyebrow>
          <Text style={[T.mono, { marginTop: 4 }]}>{String(Math.floor(sec / 60)).padStart(2, "0")}:{String(sec % 60).padStart(2, "0")} · PREVIEW</Text>
        </View>
        <View style={{ alignItems: "center", marginTop: 8 }}>
          {/* all of her, as large as the screen allows above the captions */}
          <Lucy size={Math.round(Math.max(140, Math.min(290, (height - 470) / 1.32)))} presence={muted ? "awake" : "talking"}
            say={visible ? line : null} take={turn} name />
        </View>
        <Glass style={{ marginHorizontal: GUTTER, marginTop: 10 }} inner={{ padding: 16 }}>
          <Eyebrow color={C.muted}>Captions</Eyebrow>
          <Text style={[T.light, { fontSize: 20, lineHeight: 28, marginTop: 8, minHeight: 56 }]} accessibilityLiveRegion="polite">“{line}”</Text>
          <View style={styles.callFacts}>
            <Chip glyph={{ f: "map-pin" }} label="TOWN ONLY" color={C.cool} />
            <Chip glyph={{ f: "eye-off" }} label="FRAMES NEVER KEPT" color={C.cool} />
            <Chip glyph={{ f: "users" }} label="OTHERS: A HEADCOUNT" color={C.cool} />
            {onlyMyVoice && <Chip glyph={{ f: "user-check" }} label="ONLY YOUR VOICE" color={C.cool} />}
          </View>
          <Text style={[T.small, { marginTop: 10 }]}>A preview of the call: no microphone, camera or screen is used, and nothing is sent.</Text>
        </Glass>
        <View style={styles.callBar}>
          {[
            { on: muted, set: setMuted, g: { f: muted ? "mic-off" : "mic" } as const, label: muted ? "Unmute" : "Mute" },
            { on: camera, set: setCamera, g: { f: camera ? "video" : "video-off" } as const, label: camera ? "Camera on" : "Camera off" },
            { on: speaker, set: setSpeaker, g: { f: speaker ? "volume-2" : "volume-x" } as const, label: "Speaker" },
          ].map(b => (
            <Tap key={b.label} onPress={() => b.set(!b.on)} label={b.label} style={[styles.callBtn, b.on && { backgroundColor: "rgba(255,138,61,0.16)", borderColor: C.accent }]}>
              <Icon g={b.g} size={22} color={b.on ? C.accent : C.ink} />
            </Tap>
          ))}
          <Tap onPress={onEnd} label="End the call" feel="press" style={[styles.callBtn, { backgroundColor: C.critical, borderColor: C.critical }]}>
            <Icon g={{ f: "phone-off" }} size={22} color="#FFF" />
          </Tap>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  round: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center",
           backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.hairline },
  bubble: { maxWidth: "84%", paddingVertical: 11, paddingHorizontal: 15, borderRadius: R.lg },
  mine: { borderBottomRightRadius: 6, backgroundColor: "rgba(238,235,230,0.94)" },
  dock: { paddingHorizontal: 12 },
  fade: { position: "absolute", left: 0, right: 0, height: 28 },
  dockBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.06)" },
  dockSend: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, minHeight: 42, maxHeight: 120, color: C.ink, fontFamily: F.body, fontSize: 15, paddingHorizontal: 8, paddingTop: 11, paddingBottom: 10 },
  editBox: { minHeight: 140, borderRadius: R.md, borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.04)", padding: 12 },
  callTop: { alignItems: "center", paddingTop: 54 },
  callFacts: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  callBar: { position: "absolute", left: 0, right: 0, bottom: 34, flexDirection: "row", justifyContent: "center", gap: 18 },
  callBtn: { width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center",
             backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: C.hairlineStrong },
});

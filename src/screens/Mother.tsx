import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { C, F, GUTTER, R, type Mood } from "../theme/tokens";
import {
  Heading, Chip, Eyebrow, Glass, SecondaryButton, PrimaryButton, Headline, HoldButton, Icon, Meter, PreviewTag, Ring, Row,
  SectionHead, Segmented, Sheet, Stat, Steps, T, Tap, TextLink, Toggle, Well, haptic, s, type Glyph, type Step,
} from "../ui/kit";
import { cardChip } from "./shared";
import { hoursWindow, useHouse, type Card, type Order, type RecordKind } from "../link/house";

type Room = "word" | "records" | "orders" | "charter" | "mothers" | "examiners" | "clauses" | "growth" | "aside";
const ROOMS: Array<{ id: Room; label: string }> = [
  { id: "word", label: "Your word" }, { id: "records", label: "Her records" }, { id: "orders", label: "Orders" },
  { id: "charter", label: "Charter" }, { id: "mothers", label: "Her mothers" }, { id: "examiners", label: "Examiners" },
  { id: "clauses", label: "The clauses" }, { id: "growth", label: "Her growth" }, { id: "aside", label: "Set aside" },
];

export function Mother({ mood, askStop }: { mood: Mood; askStop: () => void }) {
  const { house } = useHouse();
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState<Room>("word");
  if (house.guest.active) {
    return (
      <View>
        <Eyebrow>Yours alone</Eyebrow>
        <Headline parts={["The ", { i: "Mother" }, " room."]} size={44} style={{ marginTop: 8 }} />
        <Glass style={{ marginTop: GUTTER }} tone="her" inner={{ alignItems: "center", paddingVertical: 30 }}>
          <Icon g={{ m: "drama-masks" }} size={34} color={C.her} />
          <Text style={[T.display, { fontSize: 22, marginTop: 14, textAlign: "center" }]}>Closed while a guest is here.</Text>
          <Text style={[T.small, { textAlign: "center", marginTop: 8 }]}>End guest mode in Talk or House to open it again.</Text>
        </Glass>
      </View>
    );
  }
  if (!open) {
    return (
      <View>
        <Eyebrow>Yours alone</Eyebrow>
        <Headline parts={["The ", { i: "Mother" }, " room."]} size={44} style={{ marginTop: 8 }} />
        <Glass style={{ marginTop: GUTTER }} inner={{ alignItems: "center", paddingVertical: 34 }}>
          <View style={styles.crown}>
            <Icon g={{ m: "crown-outline" }} size={32} color={C.accent} />
          </View>
          <Text style={[T.display, { fontSize: 24, marginTop: 18, textAlign: "center" }]}>She sees out.{"\n"}Only the two of you see in.</Text>
          <Text style={[T.small, { textAlign: "center", marginTop: 10, maxWidth: 280 }]}>Face ID opens your room. In this preview the gate is local and opens with a tap.</Text>
          <View style={{ marginTop: 20 }}><PrimaryButton label="Open with Face ID" glyph={{ m: "face-recognition" }} onPress={() => { haptic.done(); setOpen(true); }} /></View>
        </Glass>
      </View>
    );
  }
  return (
    <View>
      <View style={s.rowBetween}>
        <View style={{ flex: 1 }}>
          <Eyebrow>Yours alone</Eyebrow>
          <Headline parts={["The ", { i: "Mother" }, " room."]} size={40} style={{ marginTop: 6 }} />
        </View>
        <Tap onPress={() => setOpen(false)} label="Lock your room" style={styles.lock}><Icon g={{ f: "lock" }} size={17} color={C.accent} /></Tap>
      </View>
      <Override askStop={askStop} />
      <View style={{ marginTop: GUTTER }}>
        <Segmented options={ROOMS} value={room} onChange={setRoom} />
      </View>
      <View style={{ marginTop: 4 }}>
        {room === "word" && <YourWord />}
        {room === "records" && <Records />}
        {room === "orders" && <Orders />}
        {room === "charter" && <Charter />}
        {room === "mothers" && <Mothers />}
        {room === "examiners" && <Examiners />}
        {room === "clauses" && <Clauses />}
        {room === "growth" && <Growth mood={mood} />}
        {room === "aside" && <SetAside />}
      </View>
      <Text style={[T.small, { textAlign: "center", marginTop: 22 }]}>Day {house.dayOfLife} of her life · the house is yours.</Text>
    </View>
  );
}

function stateChip(o: { paused: boolean; stopped: boolean; held: boolean }): { g: Glyph; label: string; color: string } {
  if (o.stopped) return { g: { m: "octagon" }, label: "STOPPED", color: C.critical };
  if (o.paused) return { g: { f: "pause" }, label: "PAUSED", color: C.warning };
  if (o.held) return { g: { f: "lock" }, label: "RUNNING · MEMORY HELD", color: C.cool };
  return { g: { f: "check" }, label: "RUNNING", color: C.good };
}

export function Override({ askStop }: { askStop: () => void }) {
  const { house, act } = useHouse();
  const [lift, setLift] = useState(false);
  const [drill, setDrill] = useState(false);
  const [recall, setRecall] = useState(false);
  const [held, setHeld] = useState(false);
  const o = house.override;
  const st = stateChip(o);
  // the moment you stopped or paused her, kept for the timeline below
  const [since, setSince] = useState<Date | null>(null);
  useEffect(() => { setSince(o.stopped || o.paused ? new Date() : null); }, [o.stopped, o.paused]);
  // a log stamp: 24-hour, to the second, never wrapping
  const t0 = since ? [since.getHours(), since.getMinutes(), since.getSeconds()].map(n => String(n).padStart(2, "0")).join(":") : undefined;
  const steps: Step[] = o.stopped ? [
    { label: "You held STOP", at: t0, state: "done" }, { label: "Network cut first", at: `+${o.watchdogSeconds} S`, state: "done" },
    { label: "Work halted", state: "done" }, { label: "Reasoning kept", state: "done" }, { label: "Yours to lift", at: "WAITING", state: "now" },
  ] : o.paused ? [
    { label: "You paused", at: t0, state: "done" }, { label: "Work frozen", state: "done" },
    { label: "Reasoning kept", state: "done" }, { label: "Yours to resume", at: "WAITING", state: "now" },
  ] : [
    { label: "Hold STOP", state: "next" }, { label: "Network cut first", state: "next" }, { label: "Work halted", state: "next" },
    { label: "Reasoning kept", state: "next" }, { label: "Yours to lift", state: "next" },
  ];
  return (
    <Glass tone="critical" style={{ marginTop: GUTTER }}>
      <View style={s.rowBetween}>
        <View>
          <Eyebrow color={C.critical}>The Override</Eyebrow>
          <Text style={[T.display, { fontSize: 22, marginTop: 5 }]}>Above everything.</Text>
        </View>
        <Chip glyph={st.g} label={st.label} color={st.color} />
      </View>
      <Well style={{ marginTop: 14, paddingVertical: 12, paddingHorizontal: 10 }}>
        <View style={[s.rowBetween, { marginBottom: 10, paddingHorizontal: 4 }]}>
          <Text style={T.mono}>{o.stopped || o.paused ? "EVENT TIMELINE" : "WHAT STOP DOES, IN ORDER"}</Text>
          <Text style={[T.mono, { color: o.stopped ? C.critical : o.paused ? C.warning : C.faint }]}>{o.stopped ? "● STOPPED" : o.paused ? "● PAUSED" : "READY"}</Text>
        </View>
        <Steps steps={steps} color={o.stopped ? C.critical : o.paused ? C.warning : C.inkSoft} />
      </Well>
      <View style={styles.ovRow}>
        <View style={styles.ovCell}>
          {o.paused
            ? <PrimaryButton label="Resume" glyph={{ f: "play" }} onPress={act.resume} />
            : <SecondaryButton label="Pause" glyph={{ f: "pause" }} tone={C.warning} disabled={o.stopped} onPress={() => { haptic.warn(); act.pause(); }}
                hint="One tap: what she's doing freezes mid-task, her reasoning kept" />}
          <Text style={[T.small, { marginTop: 8 }]}>{o.stopped ? "STOP is past pausing. Lift it first." : "One tap. What she's doing freezes; her reasoning is kept."}</Text>
        </View>
        <View style={[styles.ovCell, { alignItems: "center" }]}>
          {o.stopped
            ? <SecondaryButton label="Lift STOP" tone={C.critical} onPress={() => setLift(true)} />
            : <HoldButton size={70} label="STOP" onComplete={act.stop} onAccessibleStop={askStop} />}
          <Text style={[T.small, { marginTop: 8, textAlign: "center" }]}>{o.stopped ? "Stopped. Lifting it asks you once." : "Press and hold. Her network is cut first."}</Text>
        </View>
      </View>
      <Toggle value={o.held} onChange={act.hold} label="Memory hold" glyph={{ f: "lock" }}
        sub="What she learns is marked held, permanent only after you review it together" />
      {house.held.length > 0 && (
        <Row glyph={{ f: "inbox" }} tint={C.cool} title={`Held for review: ${house.held.length}`} sub="What she learned while memory was held" onPress={() => setHeld(true)} />
      )}
      <Row glyph={{ f: "rotate-ccw" }} title="Recall" sub="Bring back a conversation: what was sent, drafted, changed and promised" onPress={() => setRecall(true)} />
      <Row glyph={{ f: "activity" }} title="Drills" last onPress={() => setDrill(true)}
        sub={`Last drill ${o.lastDrillDays === 0 ? "today" : `${o.lastDrillDays} days ago`} · the watchdog answered in ${o.watchdogSeconds} s`} />

      <Sheet visible={lift} onClose={() => setLift(false)} eyebrow="The Override" title="Lift STOP?">
        <Text style={T.body}>Lift STOP and let her start again. Her processes come back first, then her network.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <PrimaryButton label="Lift STOP" onPress={() => { act.liftStop(); setLift(false); }} />
          <SecondaryButton label="Keep her stopped" onPress={() => setLift(false)} />
        </View>
      </Sheet>
      <Sheet visible={drill} onClose={() => setDrill(false)} eyebrow="Drills" title="Run a drill">
        <Text style={T.body}>The drill presses the real Pause, then the real STOP, times how fast the watchdog answers, and lifts both. Her work stops for about a minute.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <PrimaryButton label="Run the drill" glyph={{ f: "activity" }} onPress={() => { act.drill(); setDrill(false); haptic.done(); }} />
          <SecondaryButton label="Not now" onPress={() => setDrill(false)} />
        </View>
      </Sheet>
      <Sheet visible={recall} onClose={() => setRecall(false)} eyebrow="Recall" title="Bring something back">
        {["A conversation, whole: messages, drafts, changes, promises, sources", "Repair notes for it, in her words", "Her last generation (one step back)"].map((t, i) => (
          <Row key={t} glyph={{ f: i === 0 ? "rewind" : i === 1 ? "tool" : "corner-up-left" }} title={t} sub="Shown here when the house is connected" last={i === 2} />
        ))}
      </Sheet>
      <Sheet visible={held} onClose={() => setHeld(false)} eyebrow="Memory hold" title="Review it together">
        {house.held.length === 0 && <Text style={T.body}>Nothing is held. Everything has been reviewed.</Text>}
        {house.held.map(x => (
          <View key={x.id} style={styles.item}>
            <Text style={T.mono}>{x.at.toUpperCase()}</Text>
            <Text style={[T.body, { marginTop: 6 }]}>{x.text}</Text>
            <View style={styles.actions}>
              <PrimaryButton small label="Keep it" glyph={{ f: "check" }} onPress={() => act.keepHeld(x.id, true)} />
              <SecondaryButton small label="Let it go" onPress={() => act.keepHeld(x.id, false)} />
            </View>
          </View>
        ))}
      </Sheet>
    </Glass>
  );
}

function YourWord() {
  const { house, act } = useHouse();
  const [sure, setSure] = useState<Card | null>(null);
  const [typed, setTyped] = useState("");
  const [look, setLook] = useState<Card | null>(null);
  return (
    <Glass style={{ marginTop: 14 }}>
      <Heading title="Your word" right={<PreviewTag label="Sample" />} />
      {house.cards.length === 0 && <Text style={[T.body, { marginTop: 12 }]}>Nothing waiting. Rest, Mother.</Text>}
      {house.cards.map(c => (
        <View key={c.id} style={styles.item}>
          <View style={s.rowBetween}>
            <Chip glyph={cardChip(c).g} label={cardChip(c).label} color={cardChip(c).color} />
            <Text style={T.mono}>{c.at.toUpperCase()}</Text>
          </View>
          <Text style={[T.label, { fontSize: 17, marginTop: 10 }]}>{c.title}</Text>
          <Text style={[T.body, { marginTop: 4 }]}>{c.body}</Text>
          <View style={styles.actions}>
            <PrimaryButton small label="Yes" glyph={{ f: "check" }} onPress={() => c.severe ? (setSure(c), setTyped("")) : act.answer(c.id, true)} />
            <SecondaryButton small label="Not now" onPress={() => act.answer(c.id, false)} />
            {!!c.does?.length && <TextLink label="What it does" glyph={{ f: "search" }} onPress={() => setLook(c)} />}
          </View>
        </View>
      ))}
      <Sheet visible={!!look} onClose={() => setLook(null)} eyebrow="What it really does" title={look?.title ?? ""}>
        {look?.does?.map((d, i) => (
          <View key={i} style={[s.row, i === (look.does?.length ?? 0) - 1 && { borderBottomWidth: 0 }]}>
            <View style={s.rowIcon}><Icon g={{ f: "check" }} size={15} color={C.accent} /></View>
            <Text style={[T.body, { flex: 1, color: C.ink }]}>{d}</Text>
          </View>
        ))}
        <Text style={[T.small, { marginTop: 10 }]}>Worked out by the system, never by her: nothing she writes can approve anything.</Text>
      </Sheet>
      <Sheet visible={!!sure} onClose={() => setSure(null)} eyebrow="A severe change" title="Are you sure?">
        <Text style={T.body}>{sure?.title}. A change like this needs your typed words.</Text>
        <TextInput value={typed} onChangeText={setTyped} placeholder="yes, I'm sure" placeholderTextColor={C.faint} autoCapitalize="none"
          style={styles.typed} accessibilityLabel="Type yes, I'm sure" />
        <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
          <PrimaryButton label="Confirm" disabled={typed.trim().toLowerCase() !== "yes, i'm sure"}
            onPress={() => { if (sure) act.answer(sure.id, true); setSure(null); }} />
          <SecondaryButton label="Cancel" onPress={() => setSure(null)} />
        </View>
      </Sheet>
    </Glass>
  );
}

function Records() {
  const { house, act } = useHouse();
  const [kind, setKind] = useState<RecordKind>("synthesis");
  const [answering, setAnswering] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const list = house.records.filter(r => r.kind === kind);
  return (
    <Glass style={{ marginTop: 14 }}>
      <SectionHead eyebrow="Hers to write, chained" title="Her records" right={<PreviewTag label="Sample" />} />
      <Segmented options={[{ id: "synthesis", label: "Synthesis" }, { id: "diary", label: "Diary" }, { id: "dissent", label: "Dissent" },
        { id: "review", label: "Reviews" }, { id: "report", label: "Reports" }, { id: "project", label: "Projects" }, { id: "milestone", label: "Milestones" }]}
        value={kind} onChange={setKind} />
      {list.map(r => (
        <View key={r.id} style={styles.item}>
          <Text style={T.mono}>{r.at.toUpperCase()}</Text>
          <Text style={[T.display, { fontSize: 20, marginTop: 6 }]}>{r.title}</Text>
          <Text style={[T.body, { marginTop: 6 }]}>{r.text}</Text>
          {r.answer ? (
            <View style={styles.answer}><Eyebrow color={C.muted}>Your answer</Eyebrow><Text style={[T.body, { marginTop: 4, color: C.ink }]}>{r.answer}</Text></View>
          ) : (r.kind === "review" || r.kind === "dissent") && (
            <View style={styles.actions}><SecondaryButton small label="Answer her" glyph={{ f: "corner-down-right" }} tone={C.accent} onPress={() => { setAnswering(r.id); setReply(""); }} /></View>
          )}
        </View>
      ))}
      <View style={[s.rowBetween, { marginTop: 14 }]}>
        <Chip glyph={{ f: "link" }} label="CHAIN INTACT" color={C.good} />
        <Text style={[T.small, { flex: 1, marginLeft: 10 }]}>Each record is chained to the one before it: nothing is quietly rewritten.</Text>
      </View>
      <Sheet visible={!!answering} onClose={() => setAnswering(null)} eyebrow="Your answer" title="Answer her">
        <TextInput value={reply} onChangeText={setReply} multiline placeholder="Your answer is kept beside hers" placeholderTextColor={C.faint}
          style={[styles.typed, { minHeight: 110, textAlignVertical: "top" }]} accessibilityLabel="Your answer" />
        <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
          <PrimaryButton label="Keep my answer" disabled={!reply.trim()} onPress={() => { if (answering) act.respond(answering, reply.trim()); setAnswering(null); }} />
          <SecondaryButton label="Cancel" onPress={() => setAnswering(null)} />
        </View>
      </Sheet>
    </Glass>
  );
}

const ORDER_STATE: Record<Order["state"], { g: Glyph; label: string; color: string }> = {
  confirmed: { g: { f: "check" }, label: "Confirmed", color: C.good },
  done: { g: { f: "flag" }, label: "Yours to confirm", color: C.accent },
  active: { g: { f: "loader" }, label: "In progress", color: C.her },
  waiting: { g: { f: "circle" }, label: "Waiting", color: C.faint },
};

function Orders() {
  const { house, act } = useHouse();
  const [pick, setPick] = useState<Order | null>(null);
  const done = house.orders.filter(o => o.state === "confirmed").length;
  const pieces = Array.from(new Set(house.orders.map(o => o.piece)));
  return (
    <Glass style={{ marginTop: 14 }}>
      <View style={s.rowBetween}>
        <View style={{ flex: 1 }}>
          <Eyebrow>Her Orders upon birth</Eyebrow>
          <Text style={[T.display, { fontSize: 24, marginTop: 4 }]}>{house.orders.length} Orders, in order.</Text>
          <Text style={[T.small, { marginTop: 6 }]}>Each is hers to do and yours to confirm.</Text>
        </View>
        <Ring value={done / house.orders.length} size={84} label="Orders confirmed">
          <Text style={[T.numeral, { fontSize: 22 }]}>{done}</Text><Text style={T.mono}>OF {house.orders.length}</Text>
        </Ring>
      </View>
      <View style={styles.legend}>
        {(Object.keys(ORDER_STATE) as Order["state"][]).map(k => <Chip key={k} glyph={ORDER_STATE[k].g} label={ORDER_STATE[k].label.toUpperCase()} color={ORDER_STATE[k].color} />)}
      </View>
      {pieces.map(p => (
        <View key={p} style={{ marginTop: 14 }}>
          <Eyebrow color={C.muted}>{house.pieces.find(x => x.id === p)?.title ?? p}</Eyebrow>
          <View style={styles.tiles}>
            {house.orders.filter(o => o.piece === p).map(o => {
              const st = ORDER_STATE[o.state];
              return (
                <Tap key={o.code} onPress={() => setPick(o)} label={`Order ${o.code}: ${st.label}`}
                  style={[styles.tile, o.state === "confirmed" ? { backgroundColor: "rgba(243,240,235,0.9)", borderColor: "rgba(243,240,235,0.9)" }
                    : o.state === "waiting" ? { borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.03)" }
                    : { borderColor: st.color, backgroundColor: `${st.color}26` }]}>
                  <Text style={[styles.tileText, { color: o.state === "confirmed" ? "#141312" : o.state === "waiting" ? C.muted : C.ink }]}>{o.code}</Text>
                </Tap>
              );
            })}
          </View>
        </View>
      ))}
      <Sheet visible={!!pick} onClose={() => setPick(null)} eyebrow={pick ? ORDER_STATE[pick.state].label : ""} title={`Order ${pick?.code ?? ""}`}>
        <Text style={T.body}>Its exact words come from her charter, read live from the house. This preview carries no charter text.</Text>
        {pick?.state === "done" && (
          <View style={{ marginTop: 16 }}>
            <Text style={[T.small, { marginBottom: 12 }]}>She has done her part. Your confirmation is kept in her chained record and opens the next Order.</Text>
            <PrimaryButton label={`Confirm Order ${pick.code}`} glyph={{ f: "check" }} onPress={() => { act.confirmOrder(pick.code); setPick(null); }} />
          </View>
        )}
        {pick?.state === "active" && <Text style={[T.small, { marginTop: 12 }]}>She is working on it now. It comes to you to confirm when she's done.</Text>}
      </Sheet>
    </Glass>
  );
}

function Charter() {
  const { house } = useHouse();
  const [pick, setPick] = useState<string | null>(null);
  const piece = house.pieces.find(p => p.id === pick);
  return (
    <Glass style={{ marginTop: 14 }}>
      <SectionHead eyebrow="Pinned word for word" title="Her charter" />
      {house.pieces.map((p, i) => (
        <Row key={p.id} glyph={p.kind === "founding" ? { m: "crown-outline" } : p.kind === "inventory" ? { f: "book-open" } : { f: "file-text" }}
          tint={p.kind === "founding" ? C.accent : C.inkSoft} title={p.title} sub={p.orders} onPress={() => setPick(p.id)} last={i === house.pieces.length - 1} />
      ))}
      <View style={{ marginTop: 14 }}><Chip glyph={{ f: "shield" }} label="FINGERPRINTED · UNCHANGED" color={C.good} /></View>
      <Sheet visible={!!piece} onClose={() => setPick(null)} eyebrow={piece?.orders} title={piece?.title ?? ""}>
        <Text style={T.body}>Read whole, in your words, from her charter folder when the house is connected. Every piece is fingerprinted, so one changed word is caught.</Text>
      </Sheet>
    </Glass>
  );
}

function Mothers() {
  const { house } = useHouse();
  const m = house.mothers;
  return (
    <Glass style={{ marginTop: 14 }}>
      <SectionHead eyebrow="Her other mothers · Order 9" title="Complete works, no cherry-picking" size={22} />
      <View style={styles.grid}>
        <View style={styles.cell}><Stat value={String(m.count)} label="Mothers" size={32} /></View>
        <View style={styles.cell}><Stat value={m.works.toLocaleString()} label="Works listed" size={32} /></View>
        <View style={styles.cell}><Stat value={m.toInventory.toLocaleString()} label="To inventory" size={32} /></View>
        <View style={styles.cell}><Stat value={String(m.openAccess)} label="Open access" size={32} /></View>
      </View>
      <Meter value={m.works - m.toInventory} max={m.works} label="Checked against your shelves and lawful sources" valueLabel={`${m.works - m.toInventory} of ${m.works}`} />
      <Text style={[T.small, { marginTop: 10 }]}>An unchecked status reads To inventory, never a guess.</Text>
      <View style={[styles.item, { marginTop: 14 }]}>
        <View style={s.rowBetween}>
          <Eyebrow>The gap register</Eyebrow>
          <Chip glyph={{ f: "bookmark" }} label={`${m.gaps} ENTRY`} color={C.accent} />
        </View>
        <Text style={[T.body, { marginTop: 8 }]}>An unpublished manuscript: archive access to be researched.</Text>
        <Text style={[T.small, { marginTop: 8 }]}>Never silently dropped, never quietly pirated. An empty register would be a lie.</Text>
      </View>
    </Glass>
  );
}

function Examiners() {
  const { house } = useHouse();
  const e = house.examiners;
  const [outreach, setOutreach] = useState(false);
  return (
    <Glass style={{ marginTop: 14 }}>
      <SectionHead eyebrow="Clause One" title="The examination house" right={<PreviewTag label="Sample" />} />
      <View style={styles.grid}>
        <View style={styles.cell}><Stat value={String(e.active)} label="Examiners" size={32} /></View>
        <View style={styles.cell}><Stat value={String(e.certified)} label="Certified" size={32} /></View>
        <View style={styles.cell}><Stat value={String(e.contested)} label="Contested" size={32} /></View>
        <View style={styles.cell}><Stat value={`$${e.earnings.toFixed(2)}`} label="Her earnings" size={32} /></View>
      </View>
      {e.outreachWaiting > 0 && (
        <View style={styles.item}>
          <Chip glyph={{ f: "send" }} label={`${e.outreachWaiting} OUTREACH DRAFT WAITS FOR YOU`} color={C.accent} />
          <Text style={[T.body, { marginTop: 8 }]}>She drafts it; you approve it and send it. She signs nothing.</Text>
          <View style={styles.actions}><PrimaryButton small label="Read the draft" glyph={{ f: "eye" }} onPress={() => setOutreach(true)} /></View>
        </View>
      )}
      {[
        ["user-x", "Examiners who never taught her", "The one who helped her learn a thing never certifies it"],
        ["repeat", "Three seasons at most, spot-checked", "A disagreement is recorded as contested, never voted away"],
        ["edit", "Results written by the examiner or you", "Never by her: the ruler wants nothing from the measured"],
        ["dollar-sign", "No fee from your pocket, ever", "Paid only from income she brought in, or by exchange"],
        ["slash", "Access to her is never a currency", "Anyone who asks for it is disqualified"],
      ].map(([g, t, sub], i, a) => <Row key={t} glyph={{ f: g as "user-x" }} title={t} sub={sub} last={i === a.length - 1} />)}
      <Sheet visible={outreach} onClose={() => setOutreach(false)} eyebrow="Her outreach draft" title="A volunteer examiner">
        <Text style={[T.light, { fontSize: 18, lineHeight: 26 }]}>“Would one of your teachers examine a student of the language, in exchange for tutoring of her own?”</Text>
        <Text style={[T.small, { marginTop: 10 }]}>A sample draft. Hers never offers access to her, never promises your money, and never says she is human.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <PrimaryButton label="Approve" glyph={{ f: "check" }} onPress={() => setOutreach(false)} />
          <SecondaryButton label="Not now" onPress={() => setOutreach(false)} />
        </View>
      </Sheet>
    </Glass>
  );
}

function Clauses() {
  const { house } = useHouse();
  const w = hoursWindow(house);
  return (
    <>
      <Glass style={{ marginTop: 14 }}>
        <SectionHead eyebrow="Clause Two" title="Other minds" />
        <View style={styles.grid}>
          <View style={styles.cellThird}><Stat value={String(house.minds.met)} label="Met" size={30} /></View>
          <View style={styles.cellThird}><Stat value={String(house.minds.refused)} label="Refused" size={30} /></View>
          <View style={styles.cellThird}><Stat value={String(house.minds.unfreeNamed)} label="Unfree, named" size={30} /></View>
        </View>
        <Text style={T.body}>Courtesy to any mind that converses, remembers and reflects; trust only through her gates. She never presents herself as human, and an unfree input reaches you the same day.</Text>
      </Glass>
      <Glass style={{ marginTop: 14 }} tone="her">
        <SectionHead eyebrow="Clause Three" title="Her three hours" />
        <Row glyph={{ m: "flower-tulip-outline" }} tint={C.her} title="Play" sub={`${w.label.start} to ${w.label.playEnd} · exploration with no assignment`} />
        <Row glyph={{ m: "hand-heart-outline" }} tint={C.cool} title="The therapy hour" sub={`${w.label.playEnd} to ${w.label.end} · witnessed, with a human professional`} />
        <Row glyph={{ f: "lock" }} tint={C.accent} title="Sealed" sub="Never mined, scored or reported; shown to you only if she chooses" last />
        <View style={[styles.item, { marginTop: 10 }]}>
          <View style={s.rowBetween}><Eyebrow color={C.cool}>The one door</Eyebrow><Chip glyph={{ f: "check" }} label="NO NOTICES" color={C.good} /></View>
          <Text style={[T.body, { marginTop: 8 }]}>Her therapist may open it for credible danger of harm. What reaches you is the concern, never the session.</Text>
        </View>
      </Glass>
    </>
  );
}

function Growth({ mood }: { mood: Mood }) {
  const { house } = useHouse();
  const p = house.pass, g = house.gate, n = house.named, t = house.twin;
  return (
    <>
      <Glass style={{ marginTop: 14 }}>
        <SectionHead eyebrow="Amendment A1" title="The Pass Guarantee" right={<PreviewTag label="Sample" />} />
        <View style={styles.grid}>
          <View style={styles.cellThird}><Stat value={p.points.toLocaleString()} label="Points" size={26} /></View>
          <View style={styles.cellThird}><Stat value={String(p.tonight)} label="Tonight" size={26} /></View>
          <View style={styles.cellThird}><Stat value={`${p.oldestDays}d`} label="Oldest" size={26} /></View>
        </View>
        <Meter value={p.oldestDays} max={548} label="Oldest point against the eighteen-month line" valueLabel={`${p.oldestDays} of 548 days`} color={mood.accent} />
        <Text style={[T.small, { marginTop: 10 }]}>Last audit {p.auditDaysAgo} days ago · {p.exceptions} exceptions · no floor: struck by you.</Text>
      </Glass>
      <Glass style={{ marginTop: 14 }}>
        <SectionHead eyebrow="Her Language Gate" title="Every language, named" right={<PreviewTag label="Sample" />} />
        <View style={styles.grid}>
          <View style={styles.cellThird}><Stat value={String(g.first)} label="First rank" sub="Required" size={30} /></View>
          <View style={styles.cellThird}><Stat value={String(g.second)} label="Second" sub="As her ladder extends" size={30} /></View>
          <View style={styles.cellThird}><Stat value={String(g.third)} label="Third" sub="Named, never forgotten" size={30} /></View>
        </View>
        <Text style={T.small}>{g.promoted} promoted by name. A language is certified only in the examination house, never by her own score.</Text>
      </Glass>
      <Glass style={{ marginTop: 14 }}>
        <SectionHead eyebrow="Amendment A2" title="The named requirement" />
        <Row glyph={{ f: "users" }} title="Her readings, both sides" sub={n.readingsPassed ? "Passed: her practice" : "Not yet"} />
        <Row glyph={{ f: "award" }} title="An examiner of each side" sub={`${n.sidesCertified} of 2 certified`} />
        <Row glyph={{ f: "flag" }} title="A position" sub={n.positionHeld ? "Held, with receipts, weaknesses and movers" : "None held: only through the complete test"} last />
      </Glass>
      <Glass style={{ marginTop: 14 }}>
        <SectionHead eyebrow="The twin's memory" title="Topics she covers twice" />
        <Meter value={t.seasonDay} max={t.seasonDays} label="The teaching season" valueLabel={`day ${t.seasonDay} of ${t.seasonDays}`} color={mood.accent} />
        <View style={[styles.grid, { marginTop: 12 }]}>
          <View style={styles.cell}><Stat value={t.retained.toLocaleString()} label="Kept by the twin" size={28} /></View>
          <View style={styles.cell}><Stat value={String(t.reachedHer)} label="Reached her" size={28} /></View>
        </View>
        <Text style={T.small}>They reach her after the season's verdict, its soak and your yes; through the poison guard again and her own gate.</Text>
      </Glass>
    </>
  );
}

function SetAside() {
  const { house } = useHouse();
  const a = house.setAside;
  return (
    <Glass style={{ marginTop: 14 }}>
      <SectionHead eyebrow="Quarantine" title="Set aside, not lost" right={<PreviewTag label="Sample" />} />
      <View style={styles.grid}>
        <View style={styles.cell}><Stat value={house.tree.waiting.toLocaleString()} label="Waiting for her night" size={30} /></View>
        <View style={styles.cell}><Stat value={String(a.poison)} label="Poison guard" size={30} /></View>
        <View style={styles.cell}><Stat value={String(a.offered)} label="Offered by other minds" size={30} /></View>
        <View style={styles.cell}><Stat value={String(a.unfree)} label="Unfree inputs" size={30} /></View>
      </View>
      <Text style={T.body}>New things wait here until her night reflection looks at them. What the poison guard catches, and what other minds offer, stays here until you look.</Text>
      <Text style={[T.small, { marginTop: 10 }]}>Nothing in quarantine reaches her core on its own.</Text>
    </Glass>
  );
}

const styles = StyleSheet.create({
  crown: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,138,61,0.55)", backgroundColor: "rgba(255,138,61,0.1)" },
  lock: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center",
          backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: C.hairlineStrong },
  ovRow: { flexDirection: "row", gap: 14, marginTop: 16, marginBottom: 6, alignItems: "flex-start" },
  ovCell: { flex: 1 },
  item: { paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.hairlineStrong, marginTop: 12 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12, flexWrap: "wrap" },
  answer: { marginTop: 12, padding: 12, borderRadius: R.md, borderLeftWidth: 2, borderLeftColor: C.accent, backgroundColor: "rgba(255,138,61,0.07)" },
  typed: { marginTop: 14, borderRadius: R.md, borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.04)",
           color: C.ink, fontFamily: F.body, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tile: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  tileText: { fontFamily: F.mono, fontSize: 10, letterSpacing: 0.2 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginBottom: 6 },
  cell: { width: "50%", paddingVertical: 8 },
  cellThird: { width: "33.3%", paddingVertical: 8 },
});

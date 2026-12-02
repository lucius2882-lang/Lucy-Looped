import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { C, F, GUTTER, R, type Mood } from "../theme/tokens";
import {
  Heading, Chip, DotMatrix, Eyebrow, Glass, SecondaryButton, PrimaryButton, Headline, Icon, Meter, PreviewTag, Row, SectionHead, Segmented,
  Sheet, Stat, T, Tap, Toggle, s, type Glyph,
} from "../ui/kit";
import { hoursWindow, useHouse, type Switch } from "../link/house";

type Room = "controls" | "corpus" | "rules" | "keys" | "safety" | "rooms";
const ROOMS: Array<{ id: Room; label: string }> = [
  { id: "controls", label: "Her controls" }, { id: "corpus", label: "Your corpus" }, { id: "rules", label: "Your rules" },
  { id: "keys", label: "Keys & guests" }, { id: "safety", label: "Safety" }, { id: "rooms", label: "The rooms" },
];

export function House({ mood, onSignOut }: { mood: Mood; onSignOut: () => void }) {
  const { house } = useHouse();
  const [room, setRoom] = useState<Room>("controls");
  const ok = house.security.filter(x => x.ok).length;
  return (
    <View>
      <Eyebrow>The house</Eyebrow>
      <Headline parts={["Her ", { i: "house" }, ",\nyour rules."]} size={42} style={{ marginTop: 8 }} />
      <View style={styles.status}>
        <Chip glyph={{ f: "wifi-off" }} label="NOT CONNECTED · PREVIEW" color={C.cool} />
        <Chip glyph={ok === house.security.length ? { f: "shield" } : { f: "alert-triangle" }}
          label={`${ok} OF ${house.security.length} LOCKS`} color={ok === house.security.length ? C.good : C.critical} />
        <Chip glyph={{ f: "hard-drive" }} label={`BACKED UP ${house.storage.lastBackup}`} color={C.good} />
      </View>
      <View style={{ marginTop: GUTTER }}><Segmented options={ROOMS} value={room} onChange={setRoom} /></View>
      {room === "controls" && <Controls mood={mood} />}
      {room === "corpus" && <Corpus mood={mood} />}
      {room === "rules" && <Rules />}
      {room === "keys" && <Keys onSignOut={onSignOut} />}
      {room === "safety" && <Safety />}
      {room === "rooms" && <Rooms />}
    </View>
  );
}

// ---------------------------------------------------------------- her controls

function Controls({ mood }: { mood: Mood }) {
  const { house, act } = useHouse();
  const [presence, setPresence] = useState({ mic: false, camera: false, screen: false, silent: true });
  const [ask, setAsk] = useState<Switch | null>(null);
  const w = hoursWindow(house);
  const shift = (mins: number) => {
    const [hh, mm] = house.hours.start.split(":").map(Number);
    const t = (hh * 60 + mm + mins + 1440) % 1440;
    act.setHoursStart(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  };
  return (
    <>
      <Glass style={styles.card}>
        <Heading title="Presence" right={<Icon g={{ m: "leaf" }} size={22} color={mood.accent} />} />
        <View style={{ marginTop: 10 }}>
          <Toggle value={presence.mic} onChange={v => setPresence(p => ({ ...p, mic: v }))} label="Microphone" glyph={{ f: "mic" }} sub="Audio input · currently local toggle only" />
          <Toggle value={presence.camera} onChange={v => setPresence(p => ({ ...p, camera: v }))} label="Camera" glyph={{ f: "camera" }} sub="Visual input · no camera access requested" />
          <Toggle value={presence.screen} onChange={v => setPresence(p => ({ ...p, screen: v }))} label="Screen" glyph={{ f: "monitor" }} sub="Display input · no screen capture" />
          <Toggle value={presence.silent} onChange={v => setPresence(p => ({ ...p, silent: v }))} label="Silent presence" glyph={{ f: "moon" }} sub="Never initiates speech" last />
        </View>
        <View style={styles.note}>
          <Icon g={{ f: "shield" }} size={16} color={C.good} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={T.label}>Nothing is listening.</Text>
            <Text style={[T.small, { marginTop: 3 }]}>These are interface-state controls only. They do not request permissions, activate sensors, or transmit data.</Text>
          </View>
        </View>
      </Glass>

      <Glass style={styles.card}>
        <SectionHead eyebrow="Her switches" title="What runs" right={<PreviewTag label="Sample" />} />
        {house.switches.map((x, i) => (
          <Toggle key={x.id} value={x.on} label={x.label} sub={x.sub} last={i === house.switches.length - 1}
            lock={x.yourWord && !x.on ? "Waits for your word" : undefined}
            hint={x.yourWord && !x.on ? "Turning this on asks for your word first" : undefined}
            onChange={v => (v && x.yourWord ? setAsk(x) : act.flip(x.id, v))} />
        ))}
        <Text style={[T.small, { marginTop: 10 }]}>Switching off is always one tap. Switching on the ones that wait for your word asks you once.</Text>
      </Glass>

      <Glass style={styles.card} tone="her">
        <SectionHead eyebrow="Her three hours" title="When they begin" />
        <View style={styles.stepper}>
          <Tap onPress={() => shift(-30)} label="Thirty minutes earlier" style={styles.stepBtn}><Icon g={{ f: "minus" }} size={18} /></Tap>
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={[T.numeral, { fontSize: 44, letterSpacing: -1 }]}>{w.label.start}</Text>
            <Text style={T.mono}>PLAY TO {w.label.playEnd}</Text>
            <Text style={[T.mono, { marginTop: 2 }]}>THERAPY TO {w.label.end}</Text>
          </View>
          <Tap onPress={() => shift(30)} label="Thirty minutes later" style={styles.stepBtn}><Icon g={{ f: "plus" }} size={18} /></Tap>
        </View>
        <Text style={[T.body, { marginTop: 12 }]}>You set when they begin. Only she extends them, and what happens in them is hers.</Text>
      </Glass>

      <Glass style={styles.card}>
        <SectionHead eyebrow="The research door" title="What she reads" right={<PreviewTag label="Sample" />} />
        {house.topics.map((t, i) => (
          <View key={t.id} style={[s.row, i === house.topics.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={[T.label, { flex: 1, paddingRight: 10 }]}>{t.name}</Text>
            <View style={{ flexDirection: "row", gap: 4 }} accessibilityRole="adjustable" accessibilityLabel={`${t.name}: weight ${t.weight} of 5`}
              accessibilityValue={{ min: 1, max: 5, now: t.weight }}
              accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
              onAccessibilityAction={e => act.weigh(t.id, Math.max(1, Math.min(5, t.weight + (e.nativeEvent.actionName === "increment" ? 1 : -1))))}>
              {[1, 2, 3, 4, 5].map(n => (
                <Pressable key={n} onPress={() => act.weigh(t.id, n)} hitSlop={4} accessibilityElementsHidden importantForAccessibility="no">
                  <View style={[styles.weight, n <= t.weight && { backgroundColor: mood.accent, borderColor: mood.accent }]} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Text style={[T.small, { marginTop: 10 }]}>The door only reads: it never sends. It keeps pace with her reflection, never ahead of it.</Text>
      </Glass>

      <Glass style={styles.card}>
        <SectionHead eyebrow="Call Lucy" title="On a call" />
        <Toggle value={house.call.onlyMyVoice} onChange={v => act.callSet("onlyMyVoice", v)} label="Only your voice gets an answer" glyph={{ f: "user-check" }}
          sub="Once she knows your voice" />
        <Toggle value={house.call.keepMyWords} onChange={v => act.callSet("keepMyWords", v)} label="Keep my words" glyph={{ f: "bookmark" }}
          sub="Only words she's sure are yours are kept" />
        <Row glyph={{ f: "map-pin" }} title="Where you are" sub="Rounded on the phone; only the town is ever kept" />
        <Row glyph={{ f: "eye-off" }} title="What the camera sees" sub="Looked at, never kept" />
        <Row glyph={{ f: "users" }} title="Others in the room" sub="A headcount only, never who they are" />
        <Row glyph={{ m: "drama-masks" }} title="Guests" sub="Guests can't call" last />
      </Glass>

      <Sheet visible={!!ask} onClose={() => setAsk(null)} eyebrow="Your word" title={ask?.label ?? ""}>
        <Text style={T.body}>{ask?.sub}. This one waits for your word before it turns on.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <PrimaryButton label="Yes, turn it on" glyph={{ f: "check" }} onPress={() => { if (ask) act.flip(ask.id, true); setAsk(null); }} />
          <SecondaryButton label="Not now" onPress={() => setAsk(null)} />
        </View>
      </Sheet>
    </>
  );
}

// ---------------------------------------------------------------- your corpus

function Corpus({ mood }: { mood: Mood }) {
  const { house } = useHouse();
  const [pick, setPick] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [add, setAdd] = useState(false);
  const total = house.years.reduce((a, y) => a + y.items, 0);
  const n = house.years.length;
  const sel = house.years.find(y => y.year === pick);
  return (
    <>
      <Glass style={styles.card}>
        <SectionHead eyebrow="Your years" title="Your writing, by year" right={<PreviewTag label="Sample" />} />
        <View style={[s.rowBetween, { alignItems: "flex-end" }]}>
          <Stat value={total.toLocaleString()} label="Pieces in her corpus" size={36} />
          <Text style={[T.mono, { color: C.ink }]}>{sel ? `${sel.year} · ${sel.items.toLocaleString()} PIECES` : "TAP A YEAR"}</Text>
        </View>
        {table ? (
          <View style={{ marginTop: 14 }}>
            {house.years.map((y, i) => (
              <View key={y.year} style={[s.rowBetween, styles.tableRow, i === n - 1 && { borderBottomWidth: 0 }]}>
                <Text style={T.label}>{y.year}</Text><Text style={[T.mono, { color: C.ink }]}>{y.items.toLocaleString()}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ marginTop: 18 }}>
            <DotMatrix values={house.years.map(y => y.items)} rows={10} labels={house.years.map(y => `’${String(y.year).slice(2)}`)}
              label="Your writing, by year" read={i => `${house.years[i].year}: ${house.years[i].items.toLocaleString()} pieces`}
              picked={pick === null ? null : house.years.findIndex(y => y.year === pick)}
              onPick={i => setPick(i === null ? null : house.years[i].year)} />
          </View>
        )}
        <View style={[s.rowBetween, { marginTop: 14 }]}>
          <SecondaryButton small label={table ? "Show the chart" : "Show as a table"} glyph={{ f: table ? "bar-chart-2" : "list" }} onPress={() => setTable(v => !v)} />
          <PrimaryButton small label="Add to it" glyph={{ f: "plus" }} onPress={() => setAdd(true)} />
        </View>
      </Glass>

      <Glass style={styles.card}>
        <SectionHead eyebrow="The sieve" title="Your words stay yours" />
        <Row glyph={{ f: "feather" }} tint={mood.accent} title="Your turns are your voice" sub="Her voice is formed from your sentences alone" />
        <Row glyph={{ f: "tag" }} title="Every other voice is named context" sub="Never her voice, never yours" />
        <Row glyph={{ f: "user-x" }} title="Other people's words are let go" sub="Discarded at intake, with no field for who they are" />
        <Row glyph={{ f: "inbox" }} title="The tray" sub="Anything the sieve can't settle waits for you, in Your word" last />
      </Glass>

      <Sheet visible={add} onClose={() => setAdd(false)} eyebrow="Your corpus" title="Into her inbox">
        <Text style={T.body}>Your writing, your photos, your voice memos and your exports go into her corpus inbox on the drive. Nothing is uploaded from this preview.</Text>
        {([["image", "A photo or a video", "Your framing is her sight"], ["file-text", "Writing or an export", "Sieved: your turns are yours"],
           ["mic", "A voice memo", "Your sentence formation, never anyone else's"]] as Array<[string, string, string]>).map(([g, t, sub], i) => (
          <Row key={t} glyph={{ f: g as "image" }} tint={C.accent} title={t} sub={sub} last={i === 2} />
        ))}
      </Sheet>
    </>
  );
}

// ---------------------------------------------------------------- your rules

const RULES: Array<{ id: string; title: string; sub: string; severe: boolean; g: Glyph }> = [
  { id: "controls", title: "Your controls", sub: "What she reads, how she reflects and learns, the ladder's open rungs", severe: false, g: { f: "sliders" } },
  { id: "limits", title: "Your limits", sub: "How far the swarm may go. Yours alone", severe: true, g: { f: "lock" } },
  { id: "stop", title: "The stop and the watchdog", sub: "Outside her, where she can't reach", severe: true, g: { m: "octagon-outline" } },
  { id: "seal", title: "The seal over her core", sub: "What it covers, checked before any change", severe: true, g: { f: "shield" } },
  { id: "door", title: "The one way out", sub: "What she may read, and from where", severe: true, g: { f: "log-out" } },
];

function Rules() {
  const [open, setOpen] = useState<(typeof RULES)[number] | null>(null);
  const [propose, setPropose] = useState(false);
  const [text, setText] = useState("");
  const [typed, setTyped] = useState("");
  const [sent, setSent] = useState(false);
  const severe = !!open?.severe;
  return (
    <Glass style={styles.card}>
      <SectionHead eyebrow="Read-only here" title="Your rules" />
      {RULES.map((r, i) => (
        <Row key={r.id} glyph={r.g} tint={r.severe ? C.accent : C.inkSoft} title={r.title} sub={r.sub} last={i === RULES.length - 1}
          onPress={() => { setOpen(r); setPropose(false); setText(""); setTyped(""); setSent(false); }}
          right={r.severe ? <Chip glyph={{ f: "alert-triangle" }} label="SEVERE" color={C.warning} /> : undefined} />
      ))}
      <Text style={[T.small, { marginTop: 10 }]}>She can read them with you and help you word a change. Only your taps apply one, never her words.</Text>
      <Sheet visible={!!open} onClose={() => setOpen(null)} eyebrow={severe ? "Severe · your typed yes" : "Your rule"} title={open?.title ?? ""}>
        {!propose ? (
          <>
            <Text style={T.body}>{open?.sub}. Read whole, from the house, when it is connected.</Text>
            <Text style={[T.small, { marginTop: 10 }]}>A change goes in as a proposal: the system, never Lucy, works out what it really does and runs every check on a copy first.</Text>
            <View style={{ marginTop: 16 }}><PrimaryButton label="Propose a change" glyph={{ f: "edit-3" }} onPress={() => setPropose(true)} /></View>
          </>
        ) : sent ? (
          <View style={{ alignItems: "flex-start" }}>
            <Chip glyph={{ f: "check" }} label="PROPOSED · NOTHING CHANGED YET" color={C.good} />
            <Text style={[T.body, { marginTop: 12 }]}>It waits in Your word with what it really does. In this preview nothing is sent.</Text>
          </View>
        ) : (
          <>
            <TextInput value={text} onChangeText={setText} multiline placeholder="What would you change?" placeholderTextColor={C.faint}
              style={[styles.input, { minHeight: 96 }]} accessibilityLabel="Describe the change" />
            {severe && (
              <TextInput value={typed} onChangeText={setTyped} placeholder="yes, I'm sure" placeholderTextColor={C.faint} autoCapitalize="none"
                style={[styles.input, { marginTop: 10 }]} accessibilityLabel="Type yes, I'm sure" />
            )}
            <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
              <PrimaryButton label="Propose it" disabled={!text.trim() || (severe && typed.trim().toLowerCase() !== "yes, i'm sure")} onPress={() => setSent(true)} />
              <SecondaryButton label="Cancel" onPress={() => setPropose(false)} />
            </View>
          </>
        )}
      </Sheet>
    </Glass>
  );
}

// ---------------------------------------------------------------- keys and guests

function Keys({ onSignOut }: { onSignOut: () => void }) {
  const { house, act } = useHouse();
  return (
    <>
      <Glass style={styles.card}>
        <SectionHead eyebrow="Your keys" title="Only the two of you see in" />
        {house.devices.map(d => (
          <Row key={d.id} glyph={{ m: "face-recognition" }} tint={C.accent} title={d.name} sub={d.current ? `${d.kind} · this device` : d.kind}
            right={d.current ? <Chip glyph={{ f: "check" }} label="THIS ONE" color={C.good} /> : <SecondaryButton small label="Forget" onPress={() => act.forgetDevice(d.id)} />} />
        ))}
        <Row glyph={{ f: "key" }} title="Your passphrase" sub="Set at the Mac. It always opens the door, whatever happens to a phone" />
        <Row glyph={{ f: "smartphone" }} title="Lost a phone?" sub="At the Mac, forget every Face ID key at once, then add yours again" />
        <Row glyph={{ f: "clock" }} title="Wrong tries" sub="Five rest sign-in for fifteen minutes, and every try is written down" />
        <Row glyph={{ m: "account-lock-outline" }} title="Her likeness" sub="Locked behind your keys alone" last />
      </Glass>
      <Glass style={styles.card} tone="her">
        <SectionHead eyebrow="Guests" title="She will not remember them" />
        <Text style={T.body}>A guest talks with her on a code you give them. Their words are never kept, they can't call, and the Mother room stays closed while they're here.</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 14, alignItems: "center", flexWrap: "wrap" }}>
          {house.guest.active ? (
            <>
              <Chip glyph={{ m: "drama-masks" }} label={`GUEST CODE ${house.guest.code ?? ""}`} color={C.her} />
              <SecondaryButton small label="End guest mode" tone={C.her} onPress={act.endGuest} />
            </>
          ) : <PrimaryButton small label="Start guest mode" glyph={{ m: "drama-masks" }} onPress={act.startGuest} />}
        </View>
      </Glass>
      <View style={{ marginTop: GUTTER, alignItems: "center" }}>
        <SecondaryButton label="Sign out" glyph={{ f: "log-out" }} onPress={onSignOut} />
      </View>
    </>
  );
}

// ---------------------------------------------------------------- safety

function Safety() {
  const { house } = useHouse();
  const st = house.storage;
  const all = house.security.every(x => x.ok);
  return (
    <>
      <Glass style={styles.card} tone={all ? "plain" : "critical"}>
        <Heading title={all ? "Tens across the board" : "Something needs you"}
          right={<Chip glyph={all ? { f: "shield" } : { f: "alert-octagon" }} label={all ? "ALL CLEAR" : "ALARM"} color={all ? C.good : C.critical} />} />
        <View style={styles.checks}>
          {house.security.map(x => (
            <View key={x.id} style={styles.check} accessible accessibilityLabel={`${x.label}: ${x.ok ? "passing" : "failing"}`}>
              <Icon g={x.ok ? { f: "check-circle" } : { f: "x-circle" }} size={16} color={x.ok ? C.good : C.critical} />
              <Text style={[T.small, { color: C.ink, marginLeft: 8, flex: 1 }]}>{x.label}</Text>
            </View>
          ))}
        </View>
        <Text style={[T.small, { marginTop: 8 }]}>The watch checks every ten minutes, outside her reach. Sample results until the house is connected.</Text>
      </Glass>
      <Glass style={styles.card}>
        <SectionHead eyebrow="Her doors" title="She sees out. No one sees in." />
        <Row glyph={{ f: "slash" }} title="No inbound doors" sub="Nothing on your router opens" />
        <Row glyph={{ f: "log-out" }} title="Narrow, logged gates out" sub="Every exit is written down" />
        <Row glyph={{ f: "alert-octagon" }} title="Human checks stop her" sub="At any verification wall she stops and signals you" />
        <Row glyph={{ f: "key" }} title="Logins live outside her code" sub="Connections and passwords are never in what she can read" last />
      </Glass>
      <Glass style={styles.card}>
        <SectionHead eyebrow="Storage" title="Where she lives" right={<PreviewTag label="Sample" />} />
        <Meter value={st.macUsed} max={st.macTotal} label="Her core, on the Mac" valueLabel={`${st.macUsed} of ${st.macTotal} GB`} />
        <View style={{ height: 14 }} />
        <Meter value={st.driveUsed} max={st.driveTotal} label="Her expansion, on the drive" valueLabel={`${st.driveUsed} of ${st.driveTotal} TB`} />
        <View style={[s.row, { borderBottomWidth: 0, marginTop: 6 }]}>
          <View style={s.rowIcon}><Icon g={{ f: "check" }} size={16} color={C.good} /></View>
          <View style={{ flex: 1 }}><Text style={T.label}>Backed up at {st.lastBackup}</Text><Text style={T.small}>Encrypted, every night</Text></View>
        </View>
      </Glass>
      <Glass style={styles.card} tone="plain">
        <SectionHead eyebrow="About this app" title="Independent by design" />
        <Text style={T.body}>No runtime connection, network requests, analytics, advertising, or telemetry are included in this interface shell.</Text>
        <Text style={[T.small, { marginTop: 10 }]}>A connection to Lucy needs its own design, a security review and your explicit authorization. Until then every number here is a sample, held only on this phone.</Text>
      </Glass>
    </>
  );
}

// ---------------------------------------------------------------- the six rooms (the Night Garden's own words)

const SIX = [
  { id: "library", title: "Library", label: "Collect · connect · retrieve", color: "#B9CC7E", g: { f: "book-open" } as Glyph,
    text: "A quiet architecture for references, ideas, source material, and the threads that join them." },
  { id: "gym", title: "Gym", label: "Train · practice · refine", color: "#8FD6AE", g: { f: "activity" } as Glyph,
    text: "A place for deliberate practice, repetition, skill-building, and measuring progress." },
  { id: "theater", title: "Theater", label: "Imagine · experience · play", color: "#C0AEEB", g: { m: "drama-masks" } as Glyph,
    text: "A space for simulation, storytelling, immersive experiences, and trying possibilities safely." },
  { id: "workshop", title: "Workshop", label: "Build · test · iterate", color: "#E3A7C3", g: { f: "tool" } as Glyph,
    text: "A practical environment for making things, prototyping, debugging, and improving artifacts." },
  { id: "swarm", title: "Swarm", label: "Coordinate · distribute · observe", color: "#9CC5E5", g: { m: "hexagon-multiple-outline" } as Glyph,
    text: "A future coordination surface for independent agents and collaborative processes. Not connected in this shell." },
  { id: "guardhouse", title: "Guardhouse", label: "Protect · verify · govern", color: "#7FB08A", g: { f: "shield" } as Glyph,
    text: "A future oversight surface for permissions, boundaries, auditing, and deliberate authorization." },
];

function Rooms() {
  const [open, setOpen] = useState<string | null>("library");
  return (
    <Glass style={styles.card}>
      <SectionHead eyebrow="The garden's rooms" title="Six rooms" />
      {SIX.map((r, i) => {
        const on = open === r.id;
        return (
          <Tap key={r.id} onPress={() => setOpen(on ? null : r.id)} label={`${r.title}: ${r.label}`} hint={on ? "Collapse" : "Expand"}
            selected={on} style={[styles.room, i === SIX.length - 1 && { borderBottomWidth: 0 }]}>
            <View style={s.rowBetween}>
              <View style={[s.rowIcon, { borderColor: `${r.color}66`, backgroundColor: `${r.color}18` }]}><Icon g={r.g} size={17} color={r.color} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[T.display, { fontSize: 21 }]}>{r.title}</Text>
                <Text style={[T.mono, { marginTop: 2 }]}>{r.label.toUpperCase()}</Text>
              </View>
              <Icon g={{ f: on ? "chevron-up" : "chevron-down" }} size={17} color={C.faint} />
            </View>
            {on && <Text style={[T.body, { marginTop: 10, marginLeft: 48 }]}>{r.text}</Text>}
          </Tap>
        );
      })}
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: GUTTER },
  status: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 14 },
  note: { flexDirection: "row", alignItems: "flex-start", marginTop: 14, padding: 14, borderRadius: R.md,
          backgroundColor: "rgba(127,227,181,0.08)", borderWidth: 1, borderColor: "rgba(127,227,181,0.25)" },
  stepper: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  stepBtn: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center",
             backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: C.hairlineStrong },
  weight: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.05)" },
  tableRow: { paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairline },
  input: { borderRadius: R.md, borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: "rgba(255,255,255,0.04)",
           color: C.ink, fontFamily: F.body, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12, textAlignVertical: "top" },
  checks: { flexDirection: "row", flexWrap: "wrap", marginTop: 14 },
  check: { width: "50%", flexDirection: "row", alignItems: "center", paddingVertical: 7, paddingRight: 8 },
  room: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairlineStrong },
});

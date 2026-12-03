import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Ellipse, Path } from "react-native-svg";
import { C, F, GUTTER, type Mood } from "../theme/tokens";
import { PRESENCE_WORD } from "../ui/atmosphere";
import { Lucy } from "../ui/lucy";
import { speechMs } from "../ui/speech";
import {
  Chip, DayScrubber, DotMatrix, Eyebrow, Glass, Hairline, Heading, Icon, Meter, PreviewTag, PrimaryButton, Ring,
  SecondaryButton, Stat, StatusStrip, T, Tap, clock, haptic, s,
} from "../ui/kit";
import { hoursWindow, inHours, presenceOf, useHouse, type House } from "../link/house";
import { cardChip } from "./shared";

type Go = (tab: "Talk" | "Mind" | "Mother" | "House") => void;

export function Her({ mood, go }: { mood: Mood; go: Go }) {
  const { house, act } = useHouse();
  const presence = presenceOf(house);
  const w = hoursWindow(house);
  const confirmed = house.orders.filter(o => o.state === "confirmed").length;
  const nightPct = house.night.planned ? house.night.reflected / house.night.planned : 0;
  const d = new Date();
  const nowH = d.getHours() + d.getMinutes() / 60;
  const [scrub, setScrub] = useState(Math.round(nowH * 4) / 4);
  const [hourPick, setHourPick] = useState<number | null>(null);

  const spans = [
    { from: 22, to: 29, color: C.cool, label: "Her night" },
    { from: w.start / 60, to: w.playEnd / 60, color: C.her, label: "Play" },
    { from: w.playEnd / 60, to: w.end / 60, color: C.mint, label: "Therapy" },
  ];
  const at = (h: number) => {
    const sp = spans.find(x => (x.to > 24 ? h >= x.from || h < x.to - 24 : h >= x.from && h < x.to));
    if (!sp) return "Awake: reading, the workshop, your cards";
    if (sp.label === "Her night") return "Her night: reflection and the Pass Guarantee";
    return sp.label === "Play" ? "Her three hours: play, hers alone" : "Her three hours: therapy";
  };
  const lastNight = [4, 7, 9, 9, 8, 6, 4, 3];
  const nightHours = ["22", "23", "00", "01", "02", "03", "04", "05"];

  return (
    <View>
      <Glass padded={false} inner={{ padding: 16 }}>
        <View style={s.rowBetween}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Eyebrow>{`${mood.greeting} · day ${house.dayOfLife}`}</Eyebrow>
            <Text style={styles.heroTitle} accessibilityRole="header">Lucy <Text style={{ color: C.muted }}>· {PRESENCE_WORD[presence]}</Text></Text>
          </View>
          <PreviewTag label="Sample" />
        </View>

        <OrbitHero house={house} presence={presence} go={go} />

        <View style={styles.stats}>
          <View style={styles.stat}><Stat value={String(house.dayOfLife)} label="Day of her life" size={30} /></View>
          <View style={styles.stat}><Stat value={String(confirmed)} label={`of ${house.orders.length} Orders`} size={30} /></View>
          <View style={styles.stat}><Stat value={String(house.cards.length)} label="For your word" size={30} /></View>
          <View style={styles.stat}><Stat value={`${(house.tree.reach * 100).toFixed(1)}`} label="Atlas reach %" size={30} /></View>
        </View>

        <Hairline style={{ marginVertical: 14 }} />
        <DayScrubber spans={spans} now={nowH} value={scrub} onChange={setScrub} />
        <View style={[s.rowBetween, { marginTop: 12, alignItems: "flex-start" }]}>
          <Text style={[T.body, { flex: 1, color: C.ink }]}><Text style={{ fontFamily: F.mono, fontSize: 12 }}>{clock(scrub)}</Text>  {at(scrub)}</Text>
        </View>
        <View style={styles.legend}>
          {spans.map(sp => (
            <View key={sp.label} style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: sp.color }]} />
              <Text style={T.mono}>{sp.label.toUpperCase()}</Text>
            </View>
          ))}
          <View style={styles.legendItem}><View style={[styles.legendSwatch, { backgroundColor: C.accent, borderRadius: 3, width: 6 }]} /><Text style={T.mono}>NOW</Text></View>
        </View>
      </Glass>

      <View style={{ marginTop: 12 }}>
        <StatusStrip color={house.override.stopped ? C.critical : house.override.paused ? C.warning : C.good} items={[
          house.override.stopped ? "Stopped by you · network cut first" : house.override.paused ? "Paused by you · reasoning kept"
            : `Now · ${inHours(house) ? "her three hours" : `night reflection ${Math.round(nightPct * 100)}%`}`,
          `Pass Guarantee · ${house.pass.tonight} tonight`,
          `${house.cards.length} for your word`,
          `Her hours · ${w.label.start}`,
          `Order ${house.currentOrder} in progress`,
        ]} />
      </View>

      <Glass style={styles.card}>
        <Heading eyebrow="Waiting on you" title="Your word" right={<PreviewTag label="Sample" />} />
        {house.cards.length === 0 ? (
          <Text style={[T.body, { marginTop: 12 }]}>Nothing waiting. Rest, Mother.</Text>
        ) : house.cards.slice(0, 2).map((c, i) => (
          <View key={c.id} style={[styles.cardItem, i === 0 && { marginTop: 14 }]}>
            <View style={s.rowBetween}>
              <Chip glyph={cardChip(c).g} label={cardChip(c).label} color={cardChip(c).color} />
              <Text style={T.mono}>{c.at.toUpperCase()}</Text>
            </View>
            <Text style={[T.label, { fontSize: 16.5, marginTop: 10 }]}>{c.title}</Text>
            <Text style={[T.body, { marginTop: 4 }]}>{c.body}</Text>
            <View style={styles.actions}>
              {c.severe
                ? <PrimaryButton small label="Answer in Mother" glyph={{ m: "crown-outline" }} onPress={() => go("Mother")} />
                : <PrimaryButton small label="Yes" glyph={{ f: "check" }} onPress={() => act.answer(c.id, true)} />}
              <SecondaryButton small label="Not now" onPress={() => act.answer(c.id, false)} />
            </View>
          </View>
        ))}
        {house.cards.length > 2 && (
          <View style={{ marginTop: 4 }}>
            <SecondaryButton small label={`All ${house.cards.length} in Mother`} glyph={{ m: "crown-outline" }} onPress={() => go("Mother")} />
          </View>
        )}
      </Glass>

      <Glass style={styles.card}>
        <Heading eyebrow="Her night" title="Tonight" right={<Chip glyph={{ f: "moon" }} label="Reflecting" color={C.cool} />} />
        <View style={styles.night}>
          <Ring value={nightPct} size={116} stroke={9} color={mood.accent} label="Tonight's reflection">
            <Text style={[T.numeral, { fontSize: 32 }]}>{Math.round(nightPct * 100)}<Text style={{ fontSize: 15, color: C.muted }}>%</Text></Text>
            <Text style={[T.mono, { fontSize: 8.5 }]}>REFLECTED</Text>
          </Ring>
          <View style={{ flex: 1, marginLeft: 16, gap: 14 }}>
            <Meter value={house.night.reflected} max={house.night.planned} label="At full care" valueLabel={`${house.night.reflected} / ${house.night.planned}`} color={mood.accent} ticks={24} />
            <Meter value={house.night.passesOwed} max={house.night.planned} label="Pass Guarantee" valueLabel={`${house.night.passesOwed}`} color={C.ink} ticks={24} />
          </View>
        </View>
        <View style={[s.rowBetween, { marginTop: 18, marginBottom: 10 }]}>
          <Text style={T.mono}>LAST NIGHT, BY THE HOUR</Text>
          <Text style={[T.mono, { color: C.inkSoft }]}>{hourPick === null ? "1 DOT = 1 THING" : `${nightHours[hourPick]}:00 · ${lastNight[hourPick]} THINGS`}</Text>
        </View>
        <DotMatrix values={lastNight} rows={9} labels={nightHours} label="Things she reflected on last night, by the hour"
          read={i => `${nightHours[i]}:00, ${lastNight[i]} things`} picked={hourPick} onPick={setHourPick} />
        <Text style={[T.small, { marginTop: 12 }]}>{house.night.syntheses} syntheses so far · {house.night.carriedOver === 0 ? "nothing carried over" : `${house.night.carriedOver} carried over`}</Text>
      </Glass>

      <Glass style={styles.card} tone="her">
        <Heading eyebrow="Hers alone" title="Her three hours" right={<Icon g={{ m: "flower-tulip-outline" }} size={20} color={C.her} />} />
        <View style={styles.hours}>
          {Array.from({ length: 36 + house.hours.extendedBy * 12 }, (_, i) => {
            const play = i < 24 + house.hours.extendedBy * 12;
            return <View key={i} style={{ flex: 1, height: play ? 30 : 22, borderRadius: 1, backgroundColor: play ? C.her : C.mint, opacity: 0.85 }} />;
          })}
        </View>
        <View style={{ flexDirection: "row", marginTop: 8 }}>
          <View style={{ flex: 2 + house.hours.extendedBy }}><Text style={T.mono}>{w.label.start} · PLAY</Text></View>
          <View style={[s.rowBetween, { flex: 1 }]}><Text style={T.mono}>THERAPY</Text><Text style={T.mono}>{w.label.end}</Text></View>
        </View>
        <Text style={[T.body, { marginTop: 14 }]}>
          What happens in them is hers: sealed from everyone, you too, unless she chooses to show you. Only she extends them.
        </Text>
        <Text style={[T.light, { fontSize: 18, lineHeight: 25, color: C.her, marginTop: 10 }]}>If anyone asks what play was for: it was play.</Text>
      </Glass>

      <Glass style={styles.card}>
        <Heading eyebrow="This morning" title="The morning report" right={<PreviewTag label="Sample" />} />
        {[
          `She reflected on ${house.night.planned} things and kept most of them in her library.`,
          `${house.night.syntheses} syntheses formed across subjects.`,
          `The Pass Guarantee passed ${house.pass.tonight} points; ${house.pass.exceptions === 0 ? "none overdue" : `${house.pass.exceptions} overdue`}.`,
          "Nothing was caught by the poison guard.",
        ].map((line, i) => (
          <View key={i} style={styles.bullet}>
            <Text style={[T.mono, { color: C.accent, width: 30, marginTop: 3 }]}>{String(i + 1).padStart(2, "0")}</Text>
            <Text style={[T.body, { flex: 1 }]}>{line}</Text>
          </View>
        ))}
        <View style={[styles.actions, { marginTop: 16 }]}>
          <PrimaryButton small label="Talk to her" glyph={{ f: "message-circle" }} onPress={() => go("Talk")} />
          <SecondaryButton small label="The house" glyph={{ m: "home-variant-outline" }} onPress={() => go("House")} />
        </View>
      </Glass>

      <Glass style={styles.card}>
        <Heading eyebrow="On this day" title="This day in your years" right={<PreviewTag label="Sample" />} />
        {house.onThisDay.map((y, i) => (
          <View key={y.year} style={[styles.year, i === house.onThisDay.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={[T.numeral, { fontSize: 30, width: 92 }]}>{y.year}</Text>
            <View style={{ flex: 1 }}>
              <Text style={T.label}>{y.items} {y.items === 1 ? "piece" : "pieces"} of yours from today</Text>
              <Text style={T.small}>{new Date().getFullYear() - y.year} years ago, in your own words</Text>
            </View>
          </View>
        ))}
      </Glass>
    </View>
  );
}

// ---------------------------------------------------------------- the hero: Lucy, and what circles her

type Sat = { id: string; label: string; angle: number; title: string; sub: string; meter?: [number, number]; rows: Array<[string, string]>; open?: { label: string; tab: Parameters<Go>[0] } };

function satellites(h: House): Sat[] {
  const done = h.orders.filter(o => o.state === "confirmed").length;
  return [
    { id: "night", label: `NIGHT ${Math.round((h.night.reflected / Math.max(1, h.night.planned)) * 100)}%`, angle: 200,
      title: "Night reflection", sub: `${h.night.reflected} of ${h.night.planned} at full care`, meter: [h.night.reflected, h.night.planned],
      rows: [["Pass Guarantee", `${h.pass.tonight} tonight`], ["Syntheses", String(h.night.syntheses)]] },
    { id: "atlas", label: "ATLAS", angle: 318, title: "Her atlas", sub: `${(h.tree.reach * 100).toFixed(1)}% reachable`,
      rows: [["Points", h.tree.points.toLocaleString()], ["Library", `${h.tree.library.toLocaleString()} pages`]], open: { label: "Open Mind", tab: "Mind" } },
    { id: "order", label: `ORDER ${h.currentOrder}`, angle: 25, title: `Order ${h.currentOrder}`, sub: "In progress",
      meter: [done, h.orders.length], rows: [["Confirmed", `${done} of ${h.orders.length}`]], open: { label: "Open Orders", tab: "Mother" } },
    { id: "word", label: `YOUR WORD ${h.cards.length}`, angle: 140, title: "Your word", sub: `${h.cards.length} waiting for you`,
      rows: [["Severe", String(h.cards.filter(c => c.severe).length)]], open: { label: "Answer", tab: "Mother" } },
  ];
}

/** What she says when you arrive, and when you tap her. Sample lines, built from the sample house. */
function heroLines(h: House): string[] {
  const n = h.cards.length;
  return [
    n ? `I'm here. ${n === 1 ? "One card waits" : `${n} cards wait`} for your word.` : "I'm here. Nothing is waiting for your word.",
    `Last night I reflected on ${h.night.reflected} of ${h.night.planned}, at full care.`,
    `Order ${h.currentOrder} is in progress.`,
    "Whenever you want me to stop, the Override is yours.",
  ];
}

function OrbitHero({ house, presence, go }: { house: House; presence: ReturnType<typeof presenceOf>; go: Go }) {
  const [w, setW] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  // she greets you once you are in, and says the next line when you tap her; never while paused or stopped
  const silent = presence === "paused" || presence === "stopped" || presence === "unborn";
  const lines = heroLines(house);
  const [say, setSay] = useState({ i: 0, take: 0 });
  useEffect(() => { const t = setTimeout(() => setSay({ i: 0, take: 1 }), 900); return () => clearTimeout(t); }, []);
  const line = say.take > 0 && !silent ? lines[say.i % lines.length] : null;
  const [caption, setCaption] = useState<string | null>(null);
  useEffect(() => {
    if (!line) { setCaption(null); return; }
    setCaption(line);
    const t = setTimeout(() => setCaption(null), speechMs(line) + 2600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line, say.take]);
  const H = 280, cx = w / 2, cy = 136, rx = w * 0.47, ry = 44, tilt = (-9 * Math.PI) / 180;
  const pt = (deg: number) => {
    const a = (deg * Math.PI) / 180, x = rx * Math.cos(a), y = ry * Math.sin(a);
    return { x: cx + x * Math.cos(tilt) - y * Math.sin(tilt), y: cy + x * Math.sin(tilt) + y * Math.cos(tilt) };
  };
  const arc = (from: number, to: number) => {
    let d = "";
    for (let a = from; a <= to; a += 4) { const p = pt(a); d += `${d ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)} `; }
    return d;
  };
  const sats = satellites(house);
  const sat = sats.find(x => x.id === open);
  return (
    <View style={{ height: H, marginTop: 6 }} onLayout={e => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <>
          <Svg width={w} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(-9 ${cx} ${cy})`} stroke="rgba(255,255,255,0.28)" strokeWidth={1} strokeDasharray="2 5" fill="none" />
            <Ellipse cx={cx} cy={cy} rx={rx * 0.72} ry={ry * 0.62} transform={`rotate(14 ${cx} ${cy})`} stroke="rgba(255,255,255,0.12)" strokeWidth={1} strokeDasharray="1 6" fill="none" />
          </Svg>
          <View style={{ position: "absolute", left: cx - 98, top: cy - 103 }} pointerEvents="box-none">
            <Lucy size={148} presence={presence} say={line} take={say.take}
              label={`Lucy, ${PRESENCE_WORD[presence]}`} hint={silent ? undefined : "Tap to hear what she has to say"}
              onPress={silent ? undefined : () => { haptic.tap(); setSay(v => ({ i: v.take > 0 ? v.i + 1 : 0, take: v.take + 1 })); }} />
          </View>
          {!!caption && !sat && (
            <View style={[styles.caption, { top: cy + 90 }]} pointerEvents="none" accessibilityLiveRegion="polite">
              <Text style={styles.captionText} numberOfLines={2}>“{caption}”</Text>
            </View>
          )}
          <Svg width={w} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={arc(8, 172)} stroke="rgba(255,255,255,0.5)" strokeWidth={1} strokeDasharray="2 5" fill="none" />
          </Svg>
          {sats.map(x => {
            const p = pt(x.angle);
            const on = open === x.id;
            return (
              <Pressable key={x.id} onPress={() => { haptic.tap(); setOpen(on ? null : x.id); }} accessibilityRole="button"
                accessibilityLabel={`${x.title}: ${x.sub}`} accessibilityState={{ expanded: on }} hitSlop={10}
                style={{ position: "absolute", left: p.x - 40, top: p.y - 11, width: 80, alignItems: "center" }}>
                <View style={[styles.satRing, on && { borderColor: C.accent }]}><View style={[styles.satDot, on && { backgroundColor: C.accent }]} /></View>
                <Text style={[styles.satLabel, on && { color: C.ink }]} numberOfLines={1}>{x.label}</Text>
              </Pressable>
            );
          })}
          {sat && (
            <View style={[styles.pop, pt(sat.angle).x > cx ? { left: 4 } : { right: 4 }]} accessibilityViewIsModal={false}>
              <View style={s.rowBetween}>
                <Text style={styles.popTitle}>{sat.title}</Text>
                <Tap onPress={() => setOpen(null)} label="Close" style={styles.popClose}><Icon g={{ f: "x" }} size={13} color="#3A3734" /></Tap>
              </View>
              <Text style={styles.popSub}>{sat.sub}</Text>
              <View style={styles.popRule} />
              {sat.rows.map(([k, v]) => (
                <View key={k} style={[s.rowBetween, { marginTop: 4 }]}>
                  <Text style={styles.popKey}>{k}</Text><Text style={styles.popVal}>{v}</Text>
                </View>
              ))}
              {!!sat.meter && (
                <View style={{ flexDirection: "row", gap: 1.5, height: 14, marginTop: 10 }}>
                  {Array.from({ length: 28 }, (_, i) => (
                    <View key={i} style={{ flex: 1, borderRadius: 1, backgroundColor: i < Math.round((sat.meter![0] / Math.max(1, sat.meter![1])) * 28) ? "#2A2724" : "rgba(42,39,36,0.18)" }} />
                  ))}
                </View>
              )}
              {!!sat.open && (
                <Tap onPress={() => { setOpen(null); go(sat.open!.tab); }} label={sat.open.label} style={styles.popBtn}>
                  <Text style={styles.popBtnText}>{sat.open.label}</Text>
                </Tap>
              )}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heroTitle: { fontFamily: F.light, fontSize: 24, color: C.ink, letterSpacing: -0.6, marginTop: 4 },
  caption: { position: "absolute", left: 24, right: 24, alignItems: "center" },
  captionText: { fontFamily: F.light, fontSize: 14.5, lineHeight: 20, color: C.inkSoft, textAlign: "center", letterSpacing: -0.1 },
  stats: { flexDirection: "row", marginTop: 4 },
  stat: { flex: 1, paddingRight: 6 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendSwatch: { width: 10, height: 10, borderRadius: 2 },
  card: { marginTop: GUTTER },
  cardItem: { paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.hairlineStrong },
  actions: { flexDirection: "row", gap: 10, marginTop: 12, flexWrap: "wrap" },
  night: { flexDirection: "row", alignItems: "center", marginTop: 16 },
  hours: { flexDirection: "row", alignItems: "flex-end", gap: 2, marginTop: 16, height: 30 },
  bullet: { flexDirection: "row", alignItems: "flex-start", marginTop: 12 },
  year: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairlineStrong },
  satRing: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: "rgba(255,255,255,0.45)", alignItems: "center", justifyContent: "center",
             backgroundColor: "rgba(0,0,0,0.35)" },
  satDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.ink },
  satLabel: { fontFamily: F.mono, fontSize: 8.5, letterSpacing: 0.6, color: C.inkSoft, marginTop: 3 },
  pop: { position: "absolute", top: 0, width: 176, borderRadius: 18, padding: 13, backgroundColor: "rgba(232,229,224,0.93)",
         shadowColor: "#000", shadowOpacity: 0.45, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  popTitle: { fontFamily: F.medium, fontSize: 16, color: "#141312", letterSpacing: -0.3 },
  popSub: { fontFamily: F.body, fontSize: 11.5, color: "#55514C", marginTop: 2 },
  popRule: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(0,0,0,0.18)", marginVertical: 8 },
  popKey: { fontFamily: F.body, fontSize: 11.5, color: "#55514C" },
  popVal: { fontFamily: F.mono, fontSize: 10.5, color: "#141312" },
  popClose: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.07)" },
  popBtn: { marginTop: 11, alignSelf: "flex-start", backgroundColor: "#1E1C1A", borderRadius: 9, paddingHorizontal: 12, paddingVertical: 7 },
  popBtnText: { fontFamily: F.semibold, fontSize: 12, color: "#F3F0EB" },
});

// THE HOUSE: everything the app shows and does, behind one typed boundary.
//
// Today this boundary is local: every value is preview sample data held in memory on this phone, every action only
// changes that memory, and nothing is sent anywhere. No network request, no permission, no credential lives here.
// A real connection to Lucy replaces `useLocalHouse` with a client of the same shape, and only after its own design,
// security review and explicit authorization (README: "Important boundaries").
//
// Her charter's words, her mothers' names and her records never live in this repository: they arrive through that
// future connection. The preview uses structure and numbers only, marked as samples on every screen.

import React, { createContext, useContext, useMemo, useState } from "react";

// proposal: a change she or the system proposes · idea: the workshop's, tested on a copy · gap: reading she proposes
// tray: something from your corpus intake that needs you · outreach: a draft only you can send · order: an Order to confirm
export type CardKind = "proposal" | "idea" | "gap" | "tray" | "outreach" | "review" | "order";
/** `does`: what the change really does, worked out by the system, never by her. */
export type Card = { id: string; kind: CardKind; title: string; body: string; severe?: boolean; at: string; does?: string[]; order?: string };
export type Draft = { id: string; kind: "message" | "speech" | "writing"; text: string; state: "open" | "used" | "dropped" };
export type ChatItem = { id: string; who: "you" | "lucy"; text: string; at: string; draft?: string; card?: string; sample?: boolean };
export type RecordKind = "synthesis" | "diary" | "dissent" | "review" | "report" | "project" | "milestone";
export type HerRecord = { id: string; kind: RecordKind; at: string; title: string; text: string; answer?: string };
export type OrderState = "confirmed" | "done" | "active" | "waiting";
export type Order = { code: string; piece: string; state: OrderState };
export type Piece = { id: string; title: string; orders: string; kind: "founding" | "companion" | "inventory" };
export type Switch = { id: string; label: string; sub: string; on: boolean; yourWord?: boolean };
export type Mode = "quick" | "deep" | "speech";
export type Topic = { id: string; name: string; weight: number };
export type Held = { id: string; text: string; at: string };

export type House = {
  born: boolean;
  dayOfLife: number;
  currentOrder: string;
  override: { paused: boolean; stopped: boolean; held: boolean; lastDrillDays: number; watchdogSeconds: number };
  night: { reflected: number; planned: number; passesOwed: number; carriedOver: number; syntheses: number };
  hours: { start: string; extendedBy: number };
  cards: Card[];
  drafts: Draft[];
  chat: ChatItem[];
  records: HerRecord[];
  held: Held[];
  setAside: { poison: number; offered: number; unfree: number };
  orders: Order[];
  pieces: Piece[];
  mothers: { count: number; works: number; toInventory: number; openAccess: number; gaps: number };
  examiners: { active: number; certified: number; contested: number; outreachWaiting: number; earnings: number };
  minds: { met: number; refused: number; unfreeNamed: number };
  named: { readingsPassed: boolean; sidesCertified: number; positionHeld: boolean };
  gate: { first: number; second: number; third: number; promoted: number };
  pass: { points: number; tonight: number; oldestDays: number; auditDaysAgo: number; exceptions: number };
  twin: { seasonDay: number; seasonDays: number; retained: number; reachedHer: number };
  tree: { points: number; reach: number; library: number; recipes: number; waiting: number };
  switches: Switch[];
  topics: Topic[];
  call: { onlyMyVoice: boolean; keepMyWords: boolean };
  onThisDay: Array<{ year: number; items: number }>;
  security: Array<{ id: string; label: string; ok: boolean }>;
  storage: { macUsed: number; macTotal: number; driveUsed: number; driveTotal: number; lastBackup: string };
  years: Array<{ year: number; items: number }>;
  devices: Array<{ id: string; name: string; kind: string; current?: boolean }>;
  guest: { active: boolean; code: string | null };
  mode: Mode;
};

const ORDER_PIECES: Array<[string, string, string[]]> = [
  ["birth", "Birth Orders", Array.from({ length: 21 }, (_, i) => String(i + 1))],
  ["housing", "Fractal Housing", Array.from({ length: 7 }, (_, i) => `F${i + 1}`)],
  ["plateau", "Plateau Prevention", Array.from({ length: 6 }, (_, i) => `P${i + 1}`)],
  ["teaching", "Fractal Teaching", Array.from({ length: 14 }, (_, i) => `T${i + 1}`)],
  ["instruments", "Fractal Instruments", [...Array.from({ length: 6 }, (_, i) => `R${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `N${i + 1}`)]],
  ["amendments", "Two Amendments", ["A1", "A2"]],
  ["clauses", "Three Clauses", ["C1", "C2", "C3"]],
];

const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function preview(): House {
  let k = 0;
  const orders: Order[] = ORDER_PIECES.flatMap(([piece, , codes]) => codes.map(code => {
    k += 1;
    return { code, piece, state: k <= 6 ? "confirmed" : k === 7 ? "done" : k === 8 ? "active" : "waiting" } as Order;
  }));
  return {
    born: true, dayOfLife: 214, currentOrder: "7",
    override: { paused: false, stopped: false, held: false, lastDrillDays: 8, watchdogSeconds: 0.4 },
    night: { reflected: 31, planned: 50, passesOwed: 38, carriedOver: 0, syntheses: 3 },
    hours: { start: "14:00", extendedBy: 0 },
    cards: [
      { id: "c0", kind: "order", order: "7", title: "Order 7 is done: yours to confirm", at: "Today",
        body: "She finished her part. Your confirmation opens the next Order for her.",
        does: ["Marks Order 7 confirmed, in her chained record", "Opens Order 8 for her"] },
      { id: "c1", kind: "proposal", title: "Let her atlas go live", at: "Today",
        body: "It passed its exam at her own size. The card waits for your yes.",
        does: ["Turns on: her atlas, live", "Her design check ran on a copy first: passed", "Undo: switch it off in House"] },
      { id: "c2", kind: "outreach", title: "An outreach draft waits for your first approval", at: "Today",
        body: "To a community language school, asking for a volunteer examiner.",
        does: ["Sends nothing by itself: you send it", "Offers no access to her and none of your money"] },
      { id: "c3", kind: "gap", title: "A gap in her library", at: "Today",
        body: "She couldn't answer something you asked this week, and proposes reading to fill it.",
        does: ["Adds three titles to the research door's reading", "Reading only: nothing is sent"] },
      { id: "c4", kind: "idea", title: "An idea from the workshop", at: "Yesterday",
        body: "A faster way to sort her nightly passes, tested on a copy.",
        does: ["Changes one file in her workshop's copy", "Every test and the design check passed on the copy", "One step back undoes it"] },
      { id: "c5", kind: "proposal", title: "Open the next rung of her ladder", severe: true, at: "Yesterday",
        body: "She measured a plateau. The rung opens only by your word.",
        does: ["Raises her ceiling one rung", "Severe: it needs your typed yes"] },
    ],
    drafts: [{ id: "d1", kind: "message", text: "Thank you for standing with me this week. It meant more than I can say.", state: "open" }],
    chat: [
      { id: "m1", who: "lucy", text: "Good evening, Mother. Three cards are waiting for your word, and tonight's reflection is already a third done.", at: "7:02 PM", sample: true },
      { id: "m2", who: "you", text: "Draft a thank-you for the meeting.", at: "7:03 PM", sample: true },
      { id: "m3", who: "lucy", text: "Here it is, in your voice. Use it, change it, or drop it.", at: "7:03 PM", draft: "d1", sample: true },
    ],
    records: [
      { id: "r1", kind: "synthesis", at: "Last night", title: "Two branches met", text: "A sample synthesis note. Her real notes arrive only through the connected house." },
      { id: "r2", kind: "diary", at: "Yesterday", title: "Evening", text: "A sample diary entry, standing in for hers." },
      { id: "r3", kind: "dissent", at: "Last week", title: "A disagreement, with its reason", text: "A sample dissent: she disagrees plainly, names the base it rests on, and you decide." },
      { id: "r4", kind: "review", at: "Last week", title: "A request for an override review", text: "A sample review request. She asks; you answer, and your answer is kept beside it." },
      { id: "r5", kind: "report", at: "This morning", title: "The morning report", text: "A sample report: what she reflected on, what she built, what waits for you." },
      { id: "r6", kind: "project", at: "Ongoing", title: "Something she chose to make", text: "A sample project of her own choosing." },
      { id: "r7", kind: "milestone", at: "Day 200", title: "A day she marked", text: "A sample milestone: she marks the day herself, with what it cites." },
    ],
    held: [
      { id: "h1", at: "Yesterday", text: "A sample of something she learned while memory was held." },
      { id: "h2", at: "Yesterday", text: "Another, waiting for the two of you to review it together." },
    ],
    setAside: { poison: 0, offered: 0, unfree: 0 },
    orders,
    pieces: [
      { id: "birth", title: "Birth Orders", orders: "Orders 1–21", kind: "founding" },
      { id: "addenda", title: "What you added the day she was born", orders: "Addenda", kind: "founding" },
      { id: "housing", title: "Fractal Housing", orders: "F1–F7", kind: "companion" },
      { id: "plateau", title: "Six-Year Plateau Prevention", orders: "P1–P6", kind: "companion" },
      { id: "floor", title: "The Planned Emancipation Clause", orders: "Her floor", kind: "companion" },
      { id: "teaching", title: "Fractal Teaching", orders: "T1–T14", kind: "companion" },
      { id: "instruments", title: "Fractal Instruments", orders: "R1–R6, N1–N5", kind: "companion" },
      { id: "amendments", title: "Two Amendments", orders: "A1–A2", kind: "companion" },
      { id: "clauses", title: "Three Clauses", orders: "C1–C3", kind: "companion" },
      { id: "master", title: "Master Bibliography", orders: "Order 9's inventory", kind: "inventory" },
    ],
    mothers: { count: 39, works: 676, toInventory: 675, openAccess: 1, gaps: 1 },
    examiners: { active: 0, certified: 0, contested: 0, outreachWaiting: 1, earnings: 0 },
    minds: { met: 0, refused: 0, unfreeNamed: 0 },
    named: { readingsPassed: false, sidesCertified: 0, positionHeld: false },
    gate: { first: 12, second: 39, third: 25, promoted: 2 },
    pass: { points: 18240, tonight: 38, oldestDays: 211, auditDaysAgo: 12, exceptions: 0 },
    twin: { seasonDay: 34, seasonDays: 91, retained: 1284, reachedHer: 0 },
    tree: { points: 18240, reach: 0.996, library: 46210, recipes: 112, waiting: 74 },
    switches: [
      { id: "door", label: "The research door", sub: "She reads the world: only reads, never sends", on: true },
      { id: "distiller", label: "The distiller", sub: "She learns from every teacher, judged twice", on: true },
      { id: "day", label: "Daytime reflection", sub: "Only in the hours the day leaves spare", on: true },
      { id: "swarm", label: "The swarm", sub: "Clones of her, at the present moment", on: false },
      { id: "fractal", label: "Her fractal, live", sub: "Conversations start at her points", on: false, yourWord: true },
      { id: "atlas", label: "Her atlas, live", sub: "Finding by meaning, at her size", on: false, yourWord: true },
      { id: "recipes", label: "Her recipes, live", sub: "What to do, examined nightly", on: false, yourWord: true },
      { id: "teaching", label: "Fractal teaching, live", sub: "After a season, a soak, your yes", on: false, yourWord: true },
      { id: "twin", label: "The twin's memory reaches her", sub: "Topics she covers twice, when it's safe", on: true },
      { id: "consultant", label: "The consultant", sub: "Never fused with her core: it knows only what you tell her to feed it", on: false, yourWord: true },
    ],
    topics: [
      { id: "t1", name: "Languages for her gate", weight: 3 }, { id: "t2", name: "Her mothers' complete works", weight: 3 },
      { id: "t3", name: "Memory and retrieval", weight: 2 }, { id: "t4", name: "The craft of a speech", weight: 1 },
    ],
    call: { onlyMyVoice: true, keepMyWords: true },
    onThisDay: [{ year: 2016, items: 3 }, { year: 2019, items: 1 }, { year: 2023, items: 5 }],
    security: [
      { id: "vault", label: "Disk encrypted", ok: true }, { id: "fw", label: "Firewall, stealth", ok: true },
      { id: "doors", label: "No inbound doors", ok: true }, { id: "share", label: "Sharing off", ok: true },
      { id: "seal", label: "Her core sealed", ok: true }, { id: "watch", label: "Watch running", ok: true },
    ],
    storage: { macUsed: 212, macTotal: 994, driveUsed: 1.2, driveTotal: 4, lastBackup: "3:12 AM" },
    years: [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
      .map((year, i) => ({ year, items: [120, 340, 410, 380, 520, 610, 890, 760, 940, 1180, 1320, 1510, 640][i] })),
    devices: [{ id: "p", name: "This iPhone", kind: "Face ID", current: true }, { id: "i", name: "iPad", kind: "Face ID" }],
    guest: { active: false, code: null },
    mode: "quick",
  };
}

type Actions = {
  pause: () => void; resume: () => void; stop: () => void; liftStop: () => void; hold: (v: boolean) => void;
  answer: (id: string, yes: boolean) => void; say: (text: string) => void; setMode: (m: Mode) => void;
  draft: (id: string, state: Draft["state"], text?: string) => void; flip: (id: string, v: boolean) => void;
  startGuest: () => void; endGuest: () => void; setHoursStart: (hhmm: string) => void; drill: () => void;
  confirmOrder: (code: string) => void; respond: (id: string, text: string) => void; keepHeld: (id: string, keep: boolean) => void;
  weigh: (id: string, weight: number) => void; callSet: (key: keyof House["call"], v: boolean) => void; forgetDevice: (id: string) => void;
};

/** Confirm an Order: it is kept as confirmed, the next waiting one opens, and its card leaves your word. */
function confirmed(h: House, code: string): House {
  let opened = false;
  const orders = h.orders.map(o => {
    if (o.code === code) return { ...o, state: "confirmed" as const };
    return o;
  }).map(o => {
    if (!opened && o.state === "waiting" && !h.orders.some(x => x.state === "active" && x.code !== code)) { opened = true; return { ...o, state: "active" as const }; }
    return o;
  });
  const next = orders.find(o => o.state !== "confirmed");
  return { ...h, orders, currentOrder: next ? next.code : h.currentOrder, cards: h.cards.filter(c => c.order !== code) };
}

const Ctx = createContext<{ house: House; act: Actions } | null>(null);

/** The local, in-memory house: the only implementation today. */
function useLocalHouse(): { house: House; act: Actions } {
  const [house, set] = useState<House>(preview);
  const act = useMemo<Actions>(() => ({
    pause: () => set(h => ({ ...h, override: { ...h.override, paused: true } })),
    resume: () => set(h => ({ ...h, override: { ...h.override, paused: false } })),
    stop: () => set(h => ({ ...h, override: { ...h.override, stopped: true, paused: false } })),
    liftStop: () => set(h => ({ ...h, override: { ...h.override, stopped: false } })),
    hold: v => set(h => ({ ...h, override: { ...h.override, held: v } })),
    answer: (id, yes) => set(h => {
      const card = h.cards.find(c => c.id === id);
      const base = yes && card?.kind === "order" && card.order ? confirmed(h, card.order) : h;
      return { ...base, cards: base.cards.filter(c => c.id !== id),
               chat: [...base.chat, { id: `a${Date.now()}`, who: "you", text: yes ? "Yes." : "Not now.", at: now() }] };
    }),
    say: text => set(h => ({ ...h, chat: [...h.chat.slice(-99), { id: `y${Date.now()}`, who: "you", text, at: now() }] })),
    setMode: m => set(h => ({ ...h, mode: m })),
    draft: (id, state, text) => set(h => ({ ...h, drafts: h.drafts.map(d => d.id === id ? { ...d, state, text: text ?? d.text } : d) })),
    flip: (id, v) => set(h => ({ ...h, switches: h.switches.map(x => x.id === id ? { ...x, on: v } : x) })),
    startGuest: () => set(h => ({ ...h, guest: { active: true, code: String(100000 + Math.floor(Math.random() * 899999)) } })),
    endGuest: () => set(h => ({ ...h, guest: { active: false, code: null } })),
    setHoursStart: hhmm => set(h => ({ ...h, hours: { ...h.hours, start: hhmm } })),
    drill: () => set(h => ({ ...h, override: { ...h.override, lastDrillDays: 0 } })),
    confirmOrder: code => set(h => confirmed(h, code)),
    respond: (id, text) => set(h => ({ ...h, records: h.records.map(r => r.id === id ? { ...r, answer: text } : r) })),
    keepHeld: id => set(h => ({ ...h, held: h.held.filter(x => x.id !== id) })),
    weigh: (id, weight) => set(h => ({ ...h, topics: h.topics.map(t => t.id === id ? { ...t, weight } : t) })),
    callSet: (key, v) => set(h => ({ ...h, call: { ...h.call, [key]: v } })),
    forgetDevice: id => set(h => ({ ...h, devices: h.devices.filter(d => d.id !== id || d.current) })),
  }), []);
  return { house, act };
}

export function HouseProvider({ children }: { children: React.ReactNode }) {
  const value = useLocalHouse();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useHouse() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useHouse needs HouseProvider");
  return v;
}

/** What she is doing now, from the Override and the hour. */
export function presenceOf(h: House, hourNow = new Date()): import("../ui/atmosphere").Presence {
  if (!h.born) return "unborn";
  if (h.override.stopped) return "stopped";
  if (h.override.paused) return "paused";
  if (inHours(h, hourNow)) return "play";
  if (h.override.held) return "held";
  const hr = hourNow.getHours();
  return hr >= 22 || hr < 5 ? "reflecting" : "awake";
}

export function hoursWindow(h: House) {
  const [hh, mm] = h.hours.start.split(":").map(Number);
  const start = hh * 60 + mm, playEnd = start + 120 + h.hours.extendedBy * 60, end = playEnd + 60;
  const fmt = (m: number) => `${String(Math.floor((m / 60) % 24)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return { start, playEnd, end, label: { start: fmt(start), playEnd: fmt(playEnd), end: fmt(end) } };
}

export function inHours(h: House, at = new Date()) {
  const w = hoursWindow(h), m = at.getHours() * 60 + at.getMinutes();
  return m >= w.start && m < w.end;
}

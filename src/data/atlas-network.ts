import { REGIONS, type Concept } from "./ecosystem";

export type Point3 = { x: number; y: number; z: number };

type Entry = {
  id: string;
  label: string;
  regionId?: string;
  isRegion?: boolean;
  position: Point3;
  scale: number;
  color: string;
  angle: number;
  children: Entry[];
};

export const ORIGIN = "atlas";
const TURN = Math.PI * 2;
const RATIO = 0.46;
/**
 * The Mandelbulb colorway, one light per region. Inside the fractal brain
 * these may burn at full strength; everywhere else in the app the same
 * hues are held at almost imperceptible transparency.
 * Order matches REGIONS: mind, world, creation, identity, knowledge.
 */
const regionLights = ["#E35D8F", "#35B586", "#E9CE9F", "#C77BD8", "#8FD8C0"];

function hash(value: string) {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return (result >>> 0) / 4294967296;
}

function jitter(seed: number, id: string) {
  const sample = Math.sin(hash(id) * 289.65 + seed * 421.9) * 43758.5453;
  return (sample - Math.floor(sample)) * 2 - 1;
}

/**
 * Branches repeat the same spherical construction at a smaller scale.
 * A seed changes the local angles and spread; the knowledge tree supplies the
 * IDs and the edges that actually exist.
 */
export function buildAtlasNetwork(seed: number) {
  const entries = new Map<string, Entry>();
  const root: Entry = {
    id: ORIGIN, label: "Living Atlas", position: { x: 0, y: 0, z: 0 },
    scale: 145, color: "#D6F2ED", angle: 0, children: [],
  };
  entries.set(root.id, root);

  function branch(parent: Entry, id: string, label: string, index: number, count: number, color: string, regionId: string, isRegion = false) {
    const offset = isRegion ? -Math.PI / 2 : -Math.PI * .75;
    const turn = offset + TURN * index / count + jitter(seed, parent.id) * .13 + jitter(seed, id) * .095;
    const rise = jitter(seed, id + ":rise") * .31;
    const length = parent.scale * (1 + jitter(seed, id + ":spread") * .11);
    const entry: Entry = {
      id, label, regionId, isRegion, color, angle: turn,
      scale: parent.scale * RATIO,
      position: {
        x: parent.position.x + Math.cos(turn) * Math.cos(rise) * length,
        y: parent.position.y + Math.sin(turn) * Math.cos(rise) * length,
        z: parent.position.z + Math.sin(rise) * length,
      },
      children: [],
    };
    entries.set(id, entry);
    parent.children.push(entry);
    return entry;
  }

  function addConcepts(parent: Entry, items: Concept[], regionId: string) {
    items.forEach((item, index) => {
      const child = branch(parent, item.id, item.label, index, items.length, parent.color, regionId);
      addConcepts(child, item.children, regionId);
    });
  }

  REGIONS.forEach((region, index) => {
    const child = branch(root, region.id, region.label, index, REGIONS.length, regionLights[index], region.id, true);
    addConcepts(child, region.concepts, region.id);
  });
  return { root, entries };
}

export type AtlasEntry = ReturnType<typeof buildAtlasNetwork>["root"];

/* ------------------------------------------------------------------ */
/* Cross-links: the tangle.                                            */
/*                                                                     */
/* The knowledge tree is a tree — parent to child, nothing sideways.   */
/* But the concepts genuinely relate across branches, and the data     */
/* says so in its own words: a concept's label and description share   */
/* distinctive vocabulary with concepts in other subtrees (memory      */
/* speaks of "continuity", and continuity is identity's ground;        */
/* culture and language both trade in "meaning" and "symbols").        */
/* The cross-links are DERIVED from that text, deterministically:      */
/* tokenize every concept's label plus description, keep words of      */
/* five letters or more outside a stoplist of glue, weight each        */
/* shared word by its rarity across the corpus, and score every pair   */
/* that lives in a different subtree. No pair is invented — every      */
/* link can be traced to the words that earned it.                     */
/* ------------------------------------------------------------------ */

export type CrossLink = { a: string; b: string; score: number; words: string[] };

const CROSS_STOPLIST = new Set([
  "systems", "system", "patterns", "pattern", "across", "through", "change", "changes",
  "become", "becomes", "other", "their", "these", "those", "about", "between", "within",
  "among", "shared", "human", "people", "processes", "process", "using", "used", "uses",
  "while", "another", "useful", "shaped", "forms", "form", "many", "much", "more", "most",
]);

function crossTokens(label: string, description: string) {
  const tokens = new Set<string>();
  for (const word of `${label} ${description}`.toLowerCase().split(/[^a-z-]+/)) {
    for (const part of word.split("-")) {
      if (part.length >= 5 && !CROSS_STOPLIST.has(part)) tokens.add(part);
    }
  }
  return tokens;
}

export function buildCrossLinks(): CrossLink[] {
  type Flat = { id: string; regionId: string; subtree: string; tokens: Set<string> };
  const flat: Flat[] = [];
  for (const region of REGIONS) {
    const walk = (items: Concept[], subtree: string) => {
      for (const item of items) {
        flat.push({ id: item.id, regionId: region.id, subtree, tokens: crossTokens(item.label, item.description) });
        walk(item.children, subtree);
      }
    };
    for (const item of region.concepts) {
      flat.push({ id: item.id, regionId: region.id, subtree: item.id, tokens: crossTokens(item.label, item.description) });
      walk(item.children, item.id);
    }
  }
  const frequency = new Map<string, number>();
  for (const item of flat) for (const token of item.tokens) frequency.set(token, (frequency.get(token) ?? 0) + 1);
  const links: CrossLink[] = [];
  for (let i = 0; i < flat.length; i++) {
    for (let j = i + 1; j < flat.length; j++) {
      const a = flat[i];
      const b = flat[j];
      if (a.subtree === b.subtree) continue;
      const words = [...a.tokens].filter(token => b.tokens.has(token));
      if (words.length === 0) continue;
      const score = words.reduce((sum, token) => sum + 1 / (frequency.get(token) ?? 1), 0);
      // A lone faint word can join two concepts inside one region;
      // across regions it takes a real score to earn a thread.
      if (a.regionId === b.regionId && score < 0.5) continue;
      links.push({ a: a.id, b: b.id, score, words: words.sort() });
    }
  }
  return links.sort((x, y) => y.score - x.score || x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
}

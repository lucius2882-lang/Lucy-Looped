import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from "react-native-svg";
import { buildAtlasNetwork, buildCrossLinks, type AtlasEntry, type Point3 } from "../data/atlas-network";
import { radius } from "../theme";
import { REGIONS } from "../data/ecosystem";
import { SurfaceText as Text } from "./SurfaceText";

const WIDTH = 360;
const HEIGHT = 370;
const CENTER = { x: WIDTH / 2, y: HEIGHT * .5 };
/** The deepest the atlas UI will grow from a focus, matched to what the network can actually grow. */
export const ATLAS_MAX_DEPTH = 4;

/** The hues of the fractal core at the network's heart, one per
 *  generation of the canopy: the Mandelbulb colorway, with violet
 *  at the heart — the trunk — and the lace generations paling to
 *  cream at the canopy's edge. Inside the brain, and only inside
 *  the brain, color may be strong. */
const CORE_GEN_HUES = ["#8B5CF6", "#C13584", "#A4133C", "#E9CE9F", "#1E9E75", "#7C5CD6", "#EFE3C0"];

/** HER FRACTAL EQUATION (v26): the branching angle of the
 *  reference she sent — θ = 62.7°, the Romanesco family, where a
 *  trunk splitting at one fixed angle, generation after
 *  generation, weaves the hexagonal lattice canopy. One degree
 *  changes the species; this is her angle. */
const CORE_THETA = 62.7;
const CORE_RATIO = 0.76;
const CORE_GENERATIONS = 8;

/**
 * The core is GROWN, not drawn: a recursive canopy split at
 * CORE_THETA from a single trunk, by the same seeded machinery
 * family as the atlas itself (FNV hash, deterministic per
 * session seed — a breath of jitter in angle and length so it
 * reads grown rather than stamped, never random between
 * renders). Segments are grouped by generation and colored by
 * generation from CORE_GEN_HUES. The canopy is normalized into
 * a unit disc once, then placed at the core's radius.
 */
function growCoreCanopy(seedSalt: number) {
  type Seg = { x1: number; y1: number; x2: number; y2: number; gen: number };
  const segs: Seg[] = [];
  const grow = (x: number, y: number, headingDeg: number, length: number, gen: number, path: string) => {
    const rad = (headingDeg * Math.PI) / 180;
    const x2 = x + Math.cos(rad) * length;
    const y2 = y + Math.sin(rad) * length;
    segs.push({ x1: x, y1: y, x2, y2, gen });
    if (gen + 1 >= CORE_GENERATIONS) return;
    for (const side of [-1, 1]) {
      const jitter = (hash01(`core:${seedSalt}:${path}:${side}`) - 0.5) * 5;
      const lenJitter = 0.94 + hash01(`core:${seedSalt}:${path}:${side}:len`) * 0.12;
      grow(x2, y2, headingDeg + side * (CORE_THETA / 2) + jitter, length * CORE_RATIO * lenJitter, gen + 1, `${path}${side < 0 ? "l" : "r"}`);
    }
  };
  grow(0, 0, -90, 30, 0, "t");
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const s of segs) {
    minX = Math.min(minX, s.x1, s.x2); maxX = Math.max(maxX, s.x1, s.x2);
    minY = Math.min(minY, s.y1, s.y2); maxY = Math.max(maxY, s.y1, s.y2);
  }
  const scale = 2 / Math.max(maxX - minX, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const byGen = new Map<number, string>();
  for (const s of segs) {
    const d = `M${((s.x1 - cx) * scale).toFixed(2)} ${((s.y1 - cy) * scale).toFixed(2)}L${((s.x2 - cx) * scale).toFixed(2)} ${((s.y2 - cy) * scale).toFixed(2)}`;
    byGen.set(s.gen, (byGen.get(s.gen) ?? "") + d);
  }
  return [...byGen.entries()].map(([gen, d]) => ({ gen, d, hue: CORE_GEN_HUES[gen] }));
}

/* ------------------------------------------------------------------ */
/* The gold fractal sparkles that once ringed this frame are GONE    */
/* (v25, her word: "I hate the empty space and yellow fractals").    */
/* They read as yellow construction scaffolding against her sky,     */
/* and the frame they ringed was mostly void. What fills the frame   */
/* now is the web itself — see collectVisible and the cross-links.   */
/* ------------------------------------------------------------------ */

type Props = {
  focusId?: string;
  depth: number;
  reducedMotion: boolean;
  seed: number;
  onSelect: (id: string, regionId?: string) => void;
};
type Camera = Point3 & { scale: number };
type Projected = { x: number; y: number; depth: number };
type VisibleNode = { entry: AtlasEntry; parent: AtlasEntry; level: number };

function interpolate(a: number, b: number, amount: number) {
  return a + (b - a) * amount;
}

function mixPoint(a: Projected, b: Projected, amount: number): Projected {
  return { x: interpolate(a.x, b.x, amount), y: interpolate(a.y, b.y, amount), depth: interpolate(a.depth, b.depth, amount) };
}

function project(point: Point3, camera: Camera, time: number): Projected {
  const horizontal = (point.x - camera.x) * camera.scale;
  const vertical = (point.y - camera.y) * camera.scale;
  const distance = (point.z - camera.z) * camera.scale;
  const tilt = .115 * Math.sin(time * .38);
  const rolledDepth = distance * Math.cos(tilt) - horizontal * Math.sin(tilt);
  const perspective = 420 / Math.max(170, 420 - rolledDepth);
  return {
    x: CENTER.x + (horizontal * Math.cos(tilt) + distance * Math.sin(tilt)) * perspective,
    y: CENTER.y + vertical * perspective,
    depth: perspective,
  };
}

/**
 * THE CAMERA TRAVELS (v25, her word: "I want the viewer pov to zoom
 * all around the atlas when it's navigated"). Navigation is a
 * flight, never a cut: when the target camera changes — a region or
 * node tapped, a search result chosen, the depth dial turned, the
 * overview restored — the view glides from wherever it is to the new
 * framing over 950ms on an ease-in-out cubic, and the scale arcs as
 * it travels: the POV pulls back a breath at mid-flight (deeper the
 * longer the journey) before settling into the new zoom, so the
 * viewer feels carried AROUND the web, not teleported within it.
 * The un-arced camera is what gets stored, so a second tap mid-
 * flight retargets smoothly from the true position. Reduced motion
 * cuts instantly, as law.
 */
function useFlyTo(target: Camera, focusId: string, reducedMotion: boolean) {
  const [view, setView] = useState({ camera: target, time: 0, growth: 1, primaryGrowth: 1 });
  const from = useRef(target);
  const lastFocus = useRef(focusId);
  const startTime = useRef<number | undefined>(undefined);
  useEffect(() => {
    const revealPrimary = lastFocus.current !== focusId;
    lastFocus.current = focusId;
    if (reducedMotion) {
      from.current = target;
      setView({ camera: target, time: 0, growth: 1, primaryGrowth: 1 });
      return;
    }
    const previous = from.current;
    const journey = Math.hypot(target.x - previous.x, target.y - previous.y)
      + Math.abs(target.scale - previous.scale) * 60;
    const arcDepth = Math.min(0.14, journey / 900);
    let request = 0;
    let first: number | undefined;
    let painted = 0;
    const render = (now: number) => {
      request = requestAnimationFrame(render);
      if (now - painted < 40) return;
      painted = now;
      first ??= now;
      startTime.current ??= now;
      const progress = Math.min(1, (now - first) / 950);
      const t = progress < 0.5 ? 4 * progress ** 3 : 1 - ((-2 * progress + 2) ** 3) / 2;
      const base: Camera = progress === 1 ? target : {
        x: interpolate(previous.x, target.x, t),
        y: interpolate(previous.y, target.y, t),
        z: interpolate(previous.z, target.z, t),
        scale: interpolate(previous.scale, target.scale, t),
      };
      from.current = base;
      const arc = progress === 1 ? 1 : 1 - Math.sin(progress * Math.PI) * arcDepth;
      const camera = arc === 1 ? base : { ...base, scale: base.scale * arc };
      const growth = 1 - (1 - progress) ** 2;
      setView({ camera, time: (now - startTime.current) / 1000, growth, primaryGrowth: revealPrimary ? growth : 1 });
    };
    request = requestAnimationFrame(render);
    return () => cancelAnimationFrame(request);
  }, [target, focusId, reducedMotion]);
  return view;
}

function curve(from: Projected, to: Projected, bend: number) {
  const x = to.x - from.x;
  const y = to.y - from.y;
  const controlX = from.x + x * .52 - y * bend;
  const controlY = from.y + y * .52 + x * bend;
  return `M${from.x} ${from.y}Q${controlX} ${controlY} ${to.x} ${to.y}`;
}

/** Breadth-first walk of the real network: every generation below the focus, nothing invented. */
function collectVisible(focus: AtlasEntry, depth: number): VisibleNode[] {
  const result: VisibleNode[] = [];
  let frontier: VisibleNode[] = focus.children.map(entry => ({ entry, parent: focus, level: 1 }));
  let level = 1;
  while (frontier.length > 0 && level <= depth) {
    result.push(...frontier);
    frontier = frontier.flatMap(node => node.entry.children.map(entry => ({ entry, parent: node.entry, level: level + 1 })));
    level += 1;
  }
  return result;
}

function fitCamera(focus: AtlasEntry, framed: AtlasEntry[]) {
  const camera = { ...focus.position, scale: Math.min(117 / focus.scale, 8.7) };
  const entries = framed.length > 0 ? framed : focus.children;
  // Keep the true node locations in frame even as the network tilts.
  for (const time of [-4.13, 0, 4.13]) {
    const extent = entries.reduce((ratio, entry) => {
      const position = project(entry.position, camera, time);
      return Math.max(ratio, Math.abs(position.x - CENTER.x) / 143, Math.abs(position.y - CENTER.y) / 137);
    }, 1);
    camera.scale /= extent;
  }
  return camera;
}

function placeLabels<T extends { to: Projected; level: number; entry: AtlasEntry }>(limbs: T[]) {
  const occupied: { x: number; y: number; width: number }[] = [];
  return limbs.map(limb => {
    const width = limb.level === 1 ? 88 : Math.min(118, Math.max(54, limb.entry.label.length * 6.4 + 18));
    const x = Math.max(2, Math.min(WIDTH - width - 2, limb.to.x - width / 2));
    const top = Math.max(0, Math.min(HEIGHT - 44, limb.to.y));
    const choices = [top, top - 36, top + 32, top - 59, top + 54].filter(y => y >= 0 && y <= HEIGHT - 44);
    const y = choices.find(candidate => occupied.every(other =>
      Math.abs(candidate - other.y) >= 33 || x + width < other.x + 4 || other.x + other.width < x + 4
    )) ?? top;
    occupied.push({ x, y, width });
    return { ...limb, labelX: x, labelY: y, width };
  });
}

/** The derived cross-links are static data — computed once. */
const CROSS_LINKS = buildCrossLinks();

/** The same FNV hash family the network seeds itself with. */
function hash01(value: string) {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return (result >>> 0) / 4294967296;
}

export function AtlasMap({ focusId, depth, reducedMotion, seed, onSelect }: Props) {
  const network = useMemo(() => buildAtlasNetwork(seed), [seed]);
  const focus = (focusId && network.entries.get(focusId)) || network.root;
  const overview = focus === network.root;
  const levelCap = Math.max(1, Math.min(ATLAS_MAX_DEPTH, Math.floor(depth)));
  // THE WEB, DENSE (v25, her word: "Just make the web far more
  // complex and tangled. I hate the empty space."): the WHOLE subtree
  // below the focus renders at every depth setting — the real tree
  // is three generations deep, and depth 1 once showed only the
  // first of them: five region nodes alone in a void of sky. The
  // depth dial now governs what is layered ON the full tree: how
  // many generations carry labels, which tier of the derived
  // cross-links is drawn, and how many generations of fine twigs
  // the leaves sprout. Even depth 1 reads as a living web.
  const visible = useMemo(() => collectVisible(focus, 3), [focus]);
  const labelLevel = overview
    ? (levelCap >= 4 ? 3 : levelCap >= 2 ? 2 : 1)
    : Math.min(3, levelCap + 1);
  const crossFloor = levelCap >= 3 ? 0 : levelCap === 2 ? 0.33 : 0.5;
  const cameraTarget = useMemo(
    () => fitCamera(focus, visible.map(node => node.entry)),
    [focus, visible],
  );
  const { camera, time, growth, primaryGrowth } = useFlyTo(cameraTarget, focus.id, reducedMotion);
  const core = project(focus.position, camera, time);
  /** The fractal core's canopy, grown once per session seed. */
  const canopy = useMemo(() => growCoreCanopy(seed), [seed]);

  // Each generation grows out of its parent's current position, so the
  // whole web breathes outward from the core instead of snapping open.
  // There is deliberately NO de-knotting pass anymore: the v23 build
  // pushed deeper nodes apart and straightened their links so the
  // web could never tangle. She asked for the tangle — branches now
  // lie where the seeded layout puts them, and their links curve
  // across one another.
  const positions = new Map<string, Projected>([[focus.id, core]]);
  const limbs = visible.map(node => {
    const from = positions.get(node.parent.id) ?? core;
    const reveal = node.level === 1 ? primaryGrowth : growth;
    const to = mixPoint(from, project(node.entry.position, camera, time), reveal);
    positions.set(node.entry.id, to);
    return { ...node, from, to, reveal };
  });
  // The tangle: derived cross-links (see buildCrossLinks) whose two
  // endpoints are both placed. Drawn thin and faint under the tree's
  // own limbs, curving across branches — the sideways threads that
  // turn a tidy tree into a web.
  const crossLinks = CROSS_LINKS
    .filter(link => link.score >= crossFloor && positions.has(link.a) && positions.has(link.b))
    .map(link => ({
      link,
      from: positions.get(link.a)!,
      to: positions.get(link.b)!,
      color: network.entries.get(link.a)?.color ?? "#B3C1D3",
    }));
  // Fine sub-branches: every leaf sprouts two short twigs, grown from
  // the leaf's own 3D position by the same seeded branching the tree
  // uses — texture at the web's edge, never fake concepts: no
  // labels, no tap targets, no entries in the network. At depth 3
  // and beyond each twig forks once more.
  const twigs = limbs
    .filter(node => node.entry.children.length === 0)
    .flatMap(node => [0, 1].map(k => {
      const angle = hash01(`${node.entry.id}:twig${k}`) * Math.PI * 2;
      const len = node.entry.scale * 0.92;
      const tip: Point3 = {
        x: node.entry.position.x + Math.cos(angle) * len,
        y: node.entry.position.y + Math.sin(angle) * len,
        z: node.entry.position.z + (hash01(`${node.entry.id}:twigz${k}`) - 0.5) * len,
      };
      const to = mixPoint(node.to, project(tip, camera, time), 0.55 * growth);
      return { from: node.to, to, color: node.entry.color, key: `${node.entry.id}:twig${k}`, angle };
    }));
  const twigs2 = levelCap >= 3 ? twigs.flatMap(twig => [0, 1].map(k => {
    const angle = twig.angle + (k === 0 ? -0.62 : 0.62) + hash01(`${twig.key}:${k}`) * 0.4;
    const len = 11;
    return {
      from: twig.to,
      to: { ...twig.to, x: twig.to.x + Math.cos(angle) * len, y: twig.to.y + Math.sin(angle) * len },
      color: twig.color,
      key: `${twig.key}:${k}`,
    };
  })) : [];
  const active = placeLabels(limbs.filter(node => node.level <= labelLevel && node.to.x > 22 && node.to.x < WIDTH - 22 && node.to.y > 19 && node.to.y < HEIGHT - 34));
  const regionLinks = overview ? REGIONS.flatMap(region => region.connections
    .filter(id => region.id.localeCompare(id) < 0)
    .map(id => [network.entries.get(region.id)!, network.entries.get(id)!] as const)) : [];

  // Her brain sits BIG at center frame: the core's diameter is about a
  // third of the map's width at overview, with the web radiating from
  // it — the composition of her mockup, where the fractal fills the
  // middle of the page and the labels ring its edge. Mind & cognition
  // crowns the top, Knowledge holds the left, World Systems the right,
  // Identity & continuity the bottom-left, Creation the bottom-right:
  // the ring holds by construction in the seeded network layout.
  const coreRadius = overview ? 58 : 34;
  const breathe = 1 + .05 * Math.sin(time * .85);

  return (
    <View style={styles.frame} testID="atlas-network">
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Defs>
          <RadialGradient id="atlas-aura">
            <Stop offset="0" stopColor={focus.color} stopOpacity={.31} />
            <Stop offset=".155" stopColor={focus.color} stopOpacity={.18} />
            <Stop offset="1" stopColor={focus.color} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="atlas-core" cx="42%" cy="38%" r="66%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset=".18" stopColor="#DDD0FF" />
            <Stop offset=".38" stopColor="#8B5CF6" />
            <Stop offset=".56" stopColor={focus.color} stopOpacity={.75} />
            <Stop offset=".74" stopColor="#3B1470" />
            <Stop offset=".9" stopColor="#0D0A18" />
            <Stop offset="1" stopColor="#0D0A18" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="atlas-violet">
            <Stop offset="0" stopColor="#8B5CF6" stopOpacity={.5} />
            <Stop offset=".4" stopColor="#7C3AED" stopOpacity={.24} />
            <Stop offset="1" stopColor="#7C3AED" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {regionLinks.map(([first, second]) => (
          <Path key={first.id + second.id} d={curve(project(first.position, camera, time), project(second.position, camera, time), .17)}
            stroke="#B3C1D3" strokeWidth={.68} strokeOpacity={.31 * primaryGrowth} fill="none" strokeDasharray="2 5" />
        ))}
        {crossLinks.map(({ link, from, to, color }, index) => (
          <Path key={`${link.a}:${link.b}`} d={curve(from, to, index % 2 ? .24 : -.21)}
            stroke={color} strokeWidth={.72} strokeOpacity={(link.score >= 0.5 ? .20 : .12) * growth} fill="none" />
        ))}
        {twigs.map((twig, index) => (
          <G key={twig.key} opacity={.5 * growth}>
            <Path d={curve(twig.from, twig.to, index % 2 ? .19 : -.16)} fill="none" stroke={twig.color} strokeWidth={.73} />
            <Circle cx={twig.to.x} cy={twig.to.y} r={1.22} fill={twig.color} />
          </G>
        ))}
        {twigs2.map((twig, index) => (
          <G key={twig.key} opacity={.34 * growth}>
            <Path d={curve(twig.from, twig.to, index % 2 ? .15 : -.13)} fill="none" stroke={twig.color} strokeWidth={.6} />
            <Circle cx={twig.to.x} cy={twig.to.y} r={0.95} fill={twig.color} />
          </G>
        ))}
        {limbs.map(({ from, to, entry, level, reveal }, index) => {
          // The links curve at every level — a little straighter at
          // level 1 so the regions read, deeper branches keeping
          // most of the sweep so the web weaves and crosses the way
          // she asked: tangled, not tidied.
          const bend = (index % 2 ? -.15 : .13) * to.depth * (level === 1 ? 1 : level === 2 ? .85 : .7);
          const d = curve(from, to, bend);
          const mote = mixPoint(from, to, .23 + .54 * (.5 + .5 * Math.sin(time * 1.1 + index * 1.8)));
          const baseSize = level === 1 ? 7 : level === 2 ? 4.6 : 3.4;
          const size = baseSize * Math.min(1.35, to.depth) * reveal;
          return (
            <G key={entry.id} opacity={reveal} strokeLinecap="round">
              <Path d={d} fill="none" stroke={entry.color} strokeWidth={level === 1 ? 8 : 4} strokeOpacity={.075} />
              <Path d={d} fill="none" stroke={entry.color} strokeWidth={level === 1 ? 1.9 : 1.08} strokeOpacity={level === 1 ? .82 : .57} />
              <Path d={d} fill="none" stroke="#FCFFFF" strokeWidth={.54} strokeOpacity={level === 1 ? .71 : .34} />
              <Circle cx={mote.x + (from.y - to.y) * bend * .4} cy={mote.y + (to.x - from.x) * bend * .4} r={1.35}
                fill={entry.color} opacity={.85} />
              <Circle cx={to.x} cy={to.y} r={size + 7} fill={entry.color} opacity={.078} />
              <Circle cx={to.x} cy={to.y} r={size} fill="#121519" stroke={entry.color} strokeWidth={1} />
              <Circle cx={to.x - 1} cy={to.y - 1.2} r={size * .38} fill={entry.color} />
            </G>
          );
        })}
        <Circle cx={core.x} cy={core.y} r={overview ? 128 : 98} fill="url(#atlas-aura)" />
        <Circle cx={core.x} cy={core.y} r={overview ? 160 : 142} fill="url(#atlas-violet)" />
        {/* The fractal core: her brain at the center of the web,
            GROWN FROM HER EQUATION (v26) — a recursive canopy
            split at the branching angle θ = 62.7° of the
            reference she sent, the Romanesco family: one violet
            trunk, splitting and splitting again into the
            hexagonal lattice, each generation wearing its
            Mandelbulb hue, the finest lace paling to cream at
            the edge. It replaces the flat overlapping ellipses
            that sat here before ("instead of the above"). The
            canopy does not spin — a tree does not spin — it
            breathes on the map's frame clock, and a slow shimmer
            travels outward through its generations. Violet lives
            at strength here and nowhere else. */}
        <Circle cx={core.x} cy={core.y} r={coreRadius} fill="url(#atlas-core)" opacity={.22} />
        <G transform={`translate(${core.x} ${core.y}) scale(${breathe * coreRadius * 0.99})`}>
          {canopy.map(({ gen, d, hue }) => (
            <Path key={gen} d={d} fill="none" stroke={hue} strokeLinecap="round"
              strokeWidth={(4.6 - gen * 0.42) / (coreRadius * 0.99)}
              strokeOpacity={0.96 - gen * 0.045 + 0.05 * Math.sin(time * 0.9 - gen * 0.85)} />
          ))}
        </G>
        <Circle cx={core.x} cy={core.y} r={2.2} fill="#FFFFFF" opacity={.75} />
        {active.filter(item => Math.abs(item.labelY - item.to.y) > 15).map(item => (
          <Path key={item.entry.id + "-label"} d={`M${item.to.x} ${item.to.y}L${item.labelX + item.width / 2} ${item.labelY + 8}`}
            fill="none" stroke={item.entry.color} strokeOpacity={.37} strokeWidth={.7} strokeDasharray="2 2" />
        ))}
      </Svg>
      {!overview && <View pointerEvents="none" style={[styles.coreLabel, { left: `${(core.x / WIDTH) * 100 - 25}%`, top: `${((core.y + 23) / HEIGHT) * 100}%` }]}>
        <Text style={[styles.label, styles.focusLabel]} numberOfLines={2}>{focus.label}</Text>
      </View>}
      {active.map(({ entry, level, width, labelX, labelY, reveal }) => (
          <Pressable key={entry.id} accessibilityRole="button"
            accessibilityLabel={`${entry.isRegion ? "Explore" : "Open"} ${entry.label}`}
            onPress={() => onSelect(entry.id, entry.regionId)}
            style={[styles.node, {
              opacity: reveal, left: `${labelX / WIDTH * 100}%`, top: `${labelY / HEIGHT * 100}%`, width: `${width / WIDTH * 100}%`,
            }]}>
            {({ pressed }) => <Text style={[styles.label, level === 1 && styles.majorLabel, level >= 3 && styles.deepLabel, pressed && { color: entry.color }]}
              maxFontSizeMultiplier={1.2} numberOfLines={2}>{entry.label}</Text>}
          </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", maxWidth: 470, aspectRatio: WIDTH / HEIGHT, alignSelf: "center", overflow: "hidden" },
  node: { position: "absolute", minHeight: 44, alignItems: "center", paddingHorizontal: 1, paddingTop: 12, marginTop: -8 },
  label: {
    color: "#CFD6DC", fontSize: 11, lineHeight: 13, fontWeight: "600", textAlign: "center",
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: radius.chip, overflow: "hidden", backgroundColor: "rgba(9,10,13,0.74)",
  },
  majorLabel: { color: "#F7F9FB", fontSize: 13, lineHeight: 16 },
  deepLabel: { fontSize: 10, lineHeight: 12 },
  coreLabel: { position: "absolute", width: "50%", alignItems: "center" },
  focusLabel: { fontWeight: "700", fontSize: 14, lineHeight: 17, color: "#EDF1F2" },
});

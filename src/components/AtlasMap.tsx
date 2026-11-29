import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { buildAtlasNetwork, buildCrossLinks, type AtlasEntry, type Point3 } from "../data/atlas-network";
import { radius } from "../theme";
import { REGIONS } from "../data/ecosystem";
import { SurfaceText as Text } from "./SurfaceText";

const WIDTH = 360;
const HEIGHT = 370;
const CENTER = { x: WIDTH / 2, y: HEIGHT * .5 };
/** The deepest the atlas UI will grow from a focus, matched to what the network can actually grow. */
export const ATLAS_MAX_DEPTH = 4;

/* ------------------------------------------------------------------ */
/* THE WEB, MODERN (v31 — her word: "Make the fractal web modern     */
/* too. 2026"). The DATA did not change: same seeded tree, same      */
/* derived cross-links, same twigs, same label ring, same flights.   */
/* Only the drawing changed, and it changed by subtraction:          */
/*                                                                   */
/* - HAIRLINE LINES. Every stroke is a thin precise line (~1px at    */
/*   phone scale, twigs finer). No glow, no underlay spokes, no      */
/*   layered highlight pass.                                         */
/* - ONE ACCENT. The palette collapsed to a single violet family     */
/*   plus a near-white for the nearest generation. The per-region    */
/*   rainbow and the rotating Mandelbulb lobes are GONE. Depth       */
/*   reads as opacity falloff: near is bright, deep is faint.        */
/* - EXACT POINT NODES. Nodes are small filled points, sized by      */
/*   generation, the level-1 points ringed by one hairline at most.  */
/*   No orbs, no gradient blobs, no halo discs, no traveling motes.  */
/* - THE CORE IS A POINT CLUSTER. The violet heart orb and its       */
/*   gradient discs retired. In their place, the seed heart of the   */
/*   same seeded branching family drawn as exact points plus         */
/*   hairlines: dense at the center, falling off by opacity. It      */
/*   breathes slowly and does NOT spin.                              */
/* - MOTION IS A DRIFT. Constant rotation retired; the only ambient  */
/*   motion is the core's breath and a slow opacity tide washing     */
/*   across the generations. Camera flights stay — they are          */
/*   navigation, not decoration. Every motion derives from the       */
/*   view clock, so reduced motion (and Pause/Kill, which the shell  */
/*   folds into it) freezes the web completely.                      */
/* ------------------------------------------------------------------ */

/** The one accent: a restrained violet. Depth is read through its opacity. */
const ACCENT = "#8B5CF6";
/** Near-white: the nearest generation, the label ink, the core's heart. */
const NEAR_WHITE = "#F4F1FA";

/** Link weight plus presence by generation: hairlines that fade as they deepen. */
const LINK_WIDTH = [1, 0.85, 0.7];
const LINK_OPACITY = [0.8, 0.52, 0.34];
/** Node point radius by generation. */
const NODE_RADIUS = [3.3, 2.3, 1.6];
const NODE_OPACITY = [1, 0.9, 0.62];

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
    const width = limb.level === 1 ? 120 : Math.min(118, Math.max(54, limb.entry.label.length * 6.4 + 18));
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

/* ------------------------------------------------------------------ */
/* THE CORE CLUSTER (v31). The seed heart of the same branching      */
/* family, drawn exactly: six generations of points on seeded        */
/* rings around one heart point, each point hairlined to its         */
/* nearest parent in the ring inside it. Density falls outward,      */
/* opacity falls with it. Geometry is fixed — computed once, here —  */
/* so the cluster never reshuffles between frames; only its breath   */
/* moves. Positions are fractions of the core radius.                */
/* ------------------------------------------------------------------ */
type ClusterPoint = { dx: number; dy: number; r: number; gen: number; parent: number };
const CLUSTER: { points: ClusterPoint[]; links: [number, number][] } = (() => {
  const counts = [1, 5, 10, 17, 26, 38];
  const radii = [3.4, 2.2, 1.8, 1.5, 1.2, 1.0];
  const points: ClusterPoint[] = [];
  const links: [number, number][] = [];
  const ringStart: number[] = [];
  counts.forEach((count, gen) => {
    ringStart.push(points.length);
    const ringRadius = gen === 0 ? 0 : Math.pow(gen / (counts.length - 1), 1.25);
    for (let i = 0; i < count; i++) {
      if (gen === 0) {
        points.push({ dx: 0, dy: 0, r: radii[0], gen, parent: -1 });
        continue;
      }
      const angle = (i / count) * Math.PI * 2 + (hash01(`core:${gen}:${i}`) - 0.5) * 0.55;
      const jittered = ringRadius * (0.9 + hash01(`core:r:${gen}:${i}`) * 0.2);
      const index = points.length;
      points.push({ dx: Math.cos(angle) * jittered, dy: Math.sin(angle) * jittered, r: radii[gen], gen, parent: -1 });
      // Hairline to the angularly nearest point of the ring inside.
      let parent = ringStart[gen - 1];
      let best = Infinity;
      for (let p = ringStart[gen - 1]; p < ringStart[gen - 1] + counts[gen - 1]; p++) {
        const delta = Math.abs(Math.atan2(points[p].dy, points[p].dx) - angle);
        const wrapped = Math.min(delta, Math.PI * 2 - delta);
        if (wrapped < best) { best = wrapped; parent = p; }
      }
      points[index].parent = parent;
      links.push([parent, index]);
    }
  });
  return { points, links };
})();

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
  // endpoints are both placed. Drawn as the finest hairlines in the
  // frame, under the tree's own limbs — set apart from the tree by
  // weight and quiet, never by a second color.
  const crossLinks = CROSS_LINKS
    .filter(link => link.score >= crossFloor && positions.has(link.a) && positions.has(link.b))
    .map(link => ({
      link,
      from: positions.get(link.a)!,
      to: positions.get(link.b)!,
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
      return { from: node.to, to, key: `${node.entry.id}:twig${k}`, angle };
    }));
  const twigs2 = levelCap >= 3 ? twigs.flatMap(twig => [0, 1].map(k => {
    const angle = twig.angle + (k === 0 ? -0.62 : 0.62) + hash01(`${twig.key}:${k}`) * 0.4;
    const len = 11;
    return {
      from: twig.to,
      to: { ...twig.to, x: twig.to.x + Math.cos(angle) * len, y: twig.to.y + Math.sin(angle) * len },
      key: `${twig.key}:${k}`,
    };
  })) : [];
  const active = placeLabels(limbs.filter(node => node.level <= labelLevel && node.to.x > 22 && node.to.x < WIDTH - 22 && node.to.y > 19 && node.to.y < HEIGHT - 34));
  const regionLinks = overview ? REGIONS.flatMap(region => region.connections
    .filter(id => region.id.localeCompare(id) < 0)
    .map(id => [network.entries.get(region.id)!, network.entries.get(id)!] as const)) : [];

  // Her brain sits at center frame as a point cluster: the web
  // radiates from it — the composition of her mockup, where the
  // heart fills the middle of the page and the labels ring its
  // edge. Mind & cognition crowns the top, Knowledge holds the
  // left, World Systems the right, Identity & continuity the
  // bottom-left, Creation the bottom-right: the ring holds by
  // construction in the seeded network layout.
  const coreRadius = overview ? 58 : 34;
  // The breath: a slow scale drift on the view clock, nothing more.
  // No spin — the cluster's geometry is fixed, and when the clock
  // stops (reduced motion, Pause, Kill) the breath stops with it.
  const breathe = 1 + .022 * Math.sin(time * .5);
  // The tide: a slow opacity swell that washes outward through the
  // generations — each level peaks a beat after the one inside it.
  const tide = (level: number) => 0.9 + 0.1 * Math.sin(time * .4 - (level - 1) * 1.05);

  return (
    <View style={styles.frame} testID="atlas-network">
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {regionLinks.map(([first, second]) => (
          <Path key={first.id + second.id} d={curve(project(first.position, camera, time), project(second.position, camera, time), .17)}
            stroke={NEAR_WHITE} strokeWidth={.6} strokeOpacity={.2 * primaryGrowth} fill="none" strokeDasharray="2 5" />
        ))}
        {crossLinks.map(({ link, from, to }, index) => (
          <Path key={`${link.a}:${link.b}`} d={curve(from, to, index % 2 ? .24 : -.21)}
            stroke={ACCENT} strokeWidth={.6} strokeOpacity={(link.score >= 0.5 ? .17 : .1) * growth} fill="none" />
        ))}
        {twigs.map((twig, index) => (
          <G key={twig.key} opacity={growth}>
            <Path d={curve(twig.from, twig.to, index % 2 ? .19 : -.16)} fill="none" stroke={ACCENT} strokeWidth={.5} strokeOpacity={.3} />
            <Circle cx={twig.to.x} cy={twig.to.y} r={.8} fill={ACCENT} opacity={.45} />
          </G>
        ))}
        {twigs2.map((twig, index) => (
          <G key={twig.key} opacity={growth}>
            <Path d={curve(twig.from, twig.to, index % 2 ? .15 : -.13)} fill="none" stroke={ACCENT} strokeWidth={.45} strokeOpacity={.2} />
            <Circle cx={twig.to.x} cy={twig.to.y} r={.6} fill={ACCENT} opacity={.35} />
          </G>
        ))}
        {limbs.map(({ from, to, entry, level, reveal }, index) => {
          // The links curve at every level — a little straighter at
          // level 1 so the regions read, deeper branches keeping
          // most of the sweep so the web weaves and crosses the way
          // she asked: tangled, not tidied. One hairline per limb:
          // near-white at the first generation, then the one accent,
          // quieting as the generations deepen.
          const bend = (index % 2 ? -.15 : .13) * to.depth * (level === 1 ? 1 : level === 2 ? .85 : .7);
          const d = curve(from, to, bend);
          const size = NODE_RADIUS[level - 1] * Math.min(1.35, to.depth) * reveal;
          const swell = tide(level);
          return (
            <G key={entry.id} opacity={reveal} strokeLinecap="round">
              <Path d={d} fill="none"
                stroke={level === 1 ? NEAR_WHITE : ACCENT}
                strokeWidth={LINK_WIDTH[level - 1]}
                strokeOpacity={LINK_OPACITY[level - 1] * swell} />
              {level === 1 && (
                <Circle cx={to.x} cy={to.y} r={size + 1.9} fill="none" stroke={ACCENT} strokeWidth={.6} strokeOpacity={.55 * swell} />
              )}
              <Circle cx={to.x} cy={to.y} r={size}
                fill={level === 1 ? NEAR_WHITE : ACCENT}
                opacity={NODE_OPACITY[level - 1] * swell} />
            </G>
          );
        })}
        {/* The core: a point cluster, the seed heart of the web.
            Exact points plus hairlines, dense and bright at the
            center, falling off by opacity toward its edge. It
            breathes on the view clock and never spins. */}
        <G transform={`translate(${core.x} ${core.y}) scale(${breathe})`}>
          {CLUSTER.links.map(([parent, child]) => {
            const a = CLUSTER.points[parent];
            const b = CLUSTER.points[child];
            return (
              <Path key={`${parent}:${child}`}
                d={`M${a.dx * coreRadius} ${a.dy * coreRadius}L${b.dx * coreRadius} ${b.dy * coreRadius}`}
                stroke={ACCENT} strokeWidth={.55} strokeOpacity={.34 - b.gen * .035} fill="none" />
            );
          })}
          {CLUSTER.points.map((point, index) => (
            <Circle key={index} cx={point.dx * coreRadius} cy={point.dy * coreRadius} r={point.r}
              fill={point.gen <= 2 ? NEAR_WHITE : ACCENT} opacity={1 - point.gen * .11} />
          ))}
        </G>
        {active.filter(item => Math.abs(item.labelY - item.to.y) > 15).map(item => (
          <Path key={item.entry.id + "-label"} d={`M${item.to.x} ${item.to.y}L${item.labelX + item.width / 2} ${item.labelY + 8}`}
            fill="none" stroke={NEAR_WHITE} strokeOpacity={.22} strokeWidth={.6} strokeDasharray="2 2" />
        ))}
      </Svg>
      {!overview && <View pointerEvents="none" style={[styles.coreLabel, { left: `${(core.x / WIDTH) * 100 - 25}%`, top: `${((core.y + 23) / HEIGHT) * 100}%` }]}>
        <Text subhead style={[styles.label, styles.focusLabel]} numberOfLines={2}>{focus.label}</Text>
      </View>}
      {active.map(({ entry, level, width, labelX, labelY, reveal }) => (
          <Pressable key={entry.id} accessibilityRole="button"
            accessibilityLabel={`${entry.isRegion ? "Explore" : "Open"} ${entry.label}`}
            onPress={() => onSelect(entry.id, entry.regionId)}
            style={[styles.node, {
              opacity: reveal, left: `${labelX / WIDTH * 100}%`, top: `${labelY / HEIGHT * 100}%`, width: `${width / WIDTH * 100}%`,
            }]}>
            {({ pressed }) => <Text subhead style={[styles.label, entry.isRegion && styles.majorLabel, level >= 3 && styles.deepLabel, pressed && { color: ACCENT }]}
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
    color: "rgba(221,217,232,0.85)", fontSize: 11, lineHeight: 13, fontWeight: "600", textAlign: "center",
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: radius.chip, overflow: "hidden", backgroundColor: "rgba(6,6,9,0.55)",
  },
  majorLabel: { color: "#F7F5FC", fontSize: 13, lineHeight: 16, textTransform: "uppercase", letterSpacing: 1.1 },
  deepLabel: { fontSize: 10, lineHeight: 12, color: "rgba(221,217,232,0.6)" },
  coreLabel: { position: "absolute", width: "50%", alignItems: "center" },
  focusLabel: { fontWeight: "700", fontSize: 14, lineHeight: 17, color: "#F2F0F7" },
});

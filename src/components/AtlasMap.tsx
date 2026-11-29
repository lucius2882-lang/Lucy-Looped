import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import { buildAtlasNetwork, type AtlasEntry, type Point3 } from "../data/atlas-network";
import { REGIONS } from "../data/ecosystem";
import { SurfaceText as Text } from "./SurfaceText";

const WIDTH = 360;
const HEIGHT = 370;
const CENTER = { x: WIDTH / 2, y: HEIGHT * .5 };
/** The deepest the atlas UI will grow from a focus, matched to what the network can actually grow. */
export const ATLAS_MAX_DEPTH = 4;

/** The hues of the fractal core at the network's heart: the Mandelbulb
 *  colorway, with the luminous violet neural glow concentrated here.
 *  Inside the brain, and only inside the brain, color may be strong. */
const CORE_HUES = ["#A4133C", "#8B5CF6", "#1E9E75", "#4C1D95", "#EFE3C0"];

/* ------------------------------------------------------------------ */
/* Her fractal sparkles.                                               */
/*                                                                     */
/* These are NOT star shapes and not clip art. Each sparkle is grown   */
/* by the same seeded recursive branching family that grows the        */
/* atlas network itself: a burst of four rays — vertical rays long,    */
/* horizontal rays short, the proportions of the four-point sparkles   */
/* in her own Freeform composition of this page — and at the tip of    */
/* every ray a smaller burst of the same four-ray star is born,        */
/* scaled by the branching ratio, and its points branch again in       */
/* turn. Three generations: 4 rays, then 16, then 64 — 84 segments     */
/* in every sparkle, each generation finer and fainter than the one    */
/* that bore it, and each child star turned by a seeded angle off its  */
/* parent's axis, so the burst radiates instead of laddering. The      */
/* base radii are divided by the total extent                          */
/* factor (1 + r + r²), so the finished tree spans exactly the tall    */
/* and wide measures of her composition, no more. What renders is      */
/* the whole segment tree: tapered gold lines, translucent, over a     */
/* soft gold halo — light grown into the mirror, not a sticker.        */
/*                                                                     */
/* Positions and scales are hers, scaled from her canvas: a tall one   */
/* at the far left mid-height, one at top-center-right, a very large   */
/* one at the far right spanning mid-height, smaller ones lower-left   */
/* and lower-right, a small one upper-left of the core, and a tall     */
/* thin one dropping below the core. The two tallest run off the       */
/* frame's edges exactly as hers do. They live in the non-interactive  */
/* layer behind the web: never over a label, never touchable.          */
/* ------------------------------------------------------------------ */

const SPARKLES: { cx: number; cy: number; tall: number; wide: number; phase: number }[] = [
  { cx: 4, cy: 192, tall: 152, wide: 27, phase: 0 },
  { cx: 238, cy: 44, tall: 47, wide: 17, phase: 1.7 },
  { cx: 359, cy: 188, tall: 158, wide: 54, phase: 3.1 },
  { cx: 60, cy: 270, tall: 57, wide: 21, phase: 2.3 },
  { cx: 252, cy: 274, tall: 49, wide: 18, phase: 4.2 },
  { cx: 126, cy: 82, tall: 33, wide: 12, phase: 5.3 },
  { cx: 180, cy: 322, tall: 54, wide: 13, phase: 0.9 },
];

/** The same FNV hash family the atlas network seeds itself with. */
function sparkleHash(value: string) {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return (result >>> 0) / 4294967296;
}

function sparkleJitter(seedKey: string) {
  const sample = Math.sin(sparkleHash(seedKey) * 289.65 + 421.9) * 43758.5453;
  return (sample - Math.floor(sample)) * 2 - 1;
}

type SparkSegment = { x1: number; y1: number; x2: number; y2: number; depth: number; width: number };
type SparkNode = { x: number; y: number; r: number; depth: number };

const SPARK_RATIO = 0.42;
const SPARK_DEPTH = 2;
/** Total reach of a tree relative to its base radii: 1 + r + r². */
const SPARK_EXTENT = 1 + SPARK_RATIO + SPARK_RATIO * SPARK_RATIO;

/**
 * Grows one fractal sparkle: a four-point star whose points branch
 * into smaller stars of the same shape, three generations deep.
 * Returns the segment tree plus the terminal nodes where the finest
 * rays end.
 */
function growSparkle(cx: number, cy: number, tall: number, wide: number, seedKey: string) {
  const segments: SparkSegment[] = [];
  const nodes: SparkNode[] = [];
  const burst = (x: number, y: number, rTall: number, rWide: number, depth: number, path: string, rot: number) => {
    // Four rays: up, right, down, left — vertical rays take the tall
    // radius, horizontal rays the wide one, each length breathed by
    // the seed so no two sparkles grow the same tree.
    const rays: { angle: number; length: number }[] = [
      { angle: -Math.PI / 2, length: rTall },
      { angle: 0, length: rWide },
      { angle: Math.PI / 2, length: rTall },
      { angle: Math.PI, length: rWide },
    ];
    rays.forEach((ray, index) => {
      const key = `${path}:${index}`;
      const length = ray.length * (1 + sparkleJitter(seedKey + key) * 0.12);
      const angle = rot + ray.angle + sparkleJitter(seedKey + key + ":a") * 0.04;
      const ex = x + Math.cos(angle) * length;
      const ey = y + Math.sin(angle) * length;
      segments.push({ x1: x, y1: y, x2: ex, y2: ey, depth, width: Math.max(0.55, 2 - depth * 0.6) });
      if (depth < SPARK_DEPTH) {
        // The child star is born at the ray's tip: the point of the
        // parent becomes the heart of the child, the same shape at
        // the branching ratio's scale — but turned, by a seeded
        // angle, so no ray ever extends its parent in a straight
        // line. The burst radiates; it never ladders.
        const turn = sparkleJitter(seedKey + key + ":t") * 0.52;
        burst(ex, ey, rTall * SPARK_RATIO, rWide * SPARK_RATIO, depth + 1, key, rot + turn);
      } else {
        nodes.push({ x: ex, y: ey, r: 1.4, depth });
      }
    });
    if (depth > 0) nodes.push({ x, y, r: Math.max(0.85, 1.9 - depth * 0.5), depth });
  };
  burst(cx, cy, tall / SPARK_EXTENT, wide / SPARK_EXTENT, 0, seedKey, 0);
  return { segments, nodes };
}

const SPARKLE_TREES = SPARKLES.map((star, index) => growSparkle(star.cx, star.cy, star.tall, star.wide, `sparkle-${index}`));
const SPARK_DEPTH_STROKE = ["#FFD34D", "#F5B921", "#E8A33D"];
const SPARK_DEPTH_OPACITY = [0.78, 0.5, 0.3];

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
    let request = 0;
    let first: number | undefined;
    let painted = 0;
    const render = (now: number) => {
      request = requestAnimationFrame(render);
      if (now - painted < 40) return;
      painted = now;
      first ??= now;
      startTime.current ??= now;
      const progress = Math.min(1, (now - first) / 555);
      const t = 1 - (1 - progress) ** 3;
      const camera = progress === 1 ? target : {
        x: interpolate(previous.x, target.x, t),
        y: interpolate(previous.y, target.y, t),
        z: interpolate(previous.z, target.z, t),
        scale: interpolate(previous.scale, target.scale, t),
      };
      from.current = camera;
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

/** Breadth-first walk of the real network: every generation the depth allows, nothing invented. */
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

export function AtlasMap({ focusId, depth, reducedMotion, seed, onSelect }: Props) {
  const network = useMemo(() => buildAtlasNetwork(seed), [seed]);
  const focus = (focusId && network.entries.get(focusId)) || network.root;
  const overview = focus === network.root;
  const levelCap = Math.max(1, Math.min(ATLAS_MAX_DEPTH, Math.floor(depth)));
  const visible = useMemo(() => collectVisible(focus, levelCap), [focus, levelCap]);
  const cameraTarget = useMemo(
    () => fitCamera(focus, visible.map(node => node.entry)),
    [focus, visible],
  );
  const { camera, time, growth, primaryGrowth } = useFlyTo(cameraTarget, focus.id, reducedMotion);
  const core = project(focus.position, camera, time);

  // Each generation grows out of its parent's current position, so the
  // whole web breathes outward from the core instead of snapping open.
  const positions = new Map<string, Projected>([[focus.id, core]]);
  const placed: Projected[] = [core];
  const limbs = visible.map(node => {
    const from = positions.get(node.parent.id) ?? core;
    const reveal = node.level === 1 ? primaryGrowth : growth;
    let to = mixPoint(from, project(node.entry.position, camera, time), reveal);
    // De-knotted by construction: once grown, deeper nodes hold a
    // minimum separation from everything already placed except their
    // own parent, so branches radiate cleanly from the core instead
    // of converging into a tangled blob of overlapping dots at
    // center. Deterministic: nodes are placed in breadth-first order,
    // parents first, and children grow from the separated point, so
    // links, dots and labels all agree.
    if (node.level >= 2 && reveal > 0.85) {
      const MIN_SEP = 15;
      for (let pass = 0; pass < 2; pass++) {
        for (const other of placed) {
          if (other === from) continue;
          const dx = to.x - other.x;
          const dy = to.y - other.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < MIN_SEP * MIN_SEP) {
            const d = Math.sqrt(d2);
            const push = (MIN_SEP - d) / d;
            to = { ...to, x: to.x + dx * push, y: to.y + dy * push };
          } else if (d2 <= 0.01) {
            to = { ...to, x: to.x + MIN_SEP * 0.7, y: to.y + MIN_SEP * 0.4 };
          }
        }
      }
    }
    positions.set(node.entry.id, to);
    placed.push(to);
    return { ...node, from, to, reveal };
  });
  // One generation past the cap stays as faint unlabeled twigs: a
  // promise of more depth, never a fake node.
  const ghosts = visible
    .filter(node => node.level === levelCap)
    .flatMap(node => node.entry.children.map((child, index) => {
      const from = positions.get(node.entry.id)!;
      const to = mixPoint(from, project(child.position, camera, time), .38 * primaryGrowth);
      return { child, from, to, color: node.entry.color, index };
    }));
  const active = placeLabels(limbs.filter(({ to }) => to.x > 22 && to.x < WIDTH - 22 && to.y > 19 && to.y < HEIGHT - 34));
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
  const spin = (time * 5) % 360;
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
          <RadialGradient id="sparkle-halo">
            <Stop offset="0" stopColor="#FFC93D" stopOpacity={.22} />
            <Stop offset=".55" stopColor="#F5B921" stopOpacity={.08} />
            <Stop offset="1" stopColor="#F5B921" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {overview && SPARKLES.map((star, index) => {
          const tree = SPARKLE_TREES[index];
          const shimmer = reducedMotion ? .9 : .78 + .22 * Math.sin(time * 1.35 + star.phase);
          return (
            <G key={index} opacity={shimmer}>
              <Ellipse cx={star.cx} cy={star.cy} rx={star.wide * 2.6} ry={star.tall * .98} fill="url(#sparkle-halo)" />
              {tree.segments.map((segment, segmentIndex) => (
                <Line key={segmentIndex}
                  x1={segment.x1} y1={segment.y1} x2={segment.x2} y2={segment.y2}
                  stroke={SPARK_DEPTH_STROKE[segment.depth]} strokeOpacity={SPARK_DEPTH_OPACITY[segment.depth]}
                  strokeWidth={segment.width} strokeLinecap="round" />
              ))}
              {tree.nodes.map((node, nodeIndex) => (
                <Circle key={nodeIndex} cx={node.x} cy={node.y} r={node.r}
                  fill="#FFE9A8" fillOpacity={SPARK_DEPTH_OPACITY[node.depth]} />
              ))}
            </G>
          );
        })}
        {regionLinks.map(([first, second]) => (
          <Path key={first.id + second.id} d={curve(project(first.position, camera, time), project(second.position, camera, time), .17)}
            stroke="#B3C1D3" strokeWidth={.68} strokeOpacity={.31 * primaryGrowth} fill="none" strokeDasharray="2 5" />
        ))}
        {ghosts.map(({ child, from, to, color, index }) => (
          <G key={child.id} opacity={.5 * primaryGrowth}>
            <Path d={curve(from, to, index % 2 ? .19 : -.16)} fill="none" stroke={color} strokeWidth={.73} />
            <Circle cx={to.x} cy={to.y} r={1.22} fill={color} />
          </G>
        ))}
        {limbs.map(({ from, to, entry, level, reveal }, index) => {
          // Straighter runs the deeper the branch: level-1 limbs sweep,
          // deeper links run nearly direct, so lines radiate from the
          // core instead of crossing into a knot.
          const bend = (index % 2 ? -.15 : .13) * to.depth * (level === 1 ? 1 : level === 2 ? .5 : .25);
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
        {/* The fractal core: her brain at the center of the web. A
            radiant violet heart — white to lavender to violet —
            with Mandelbulb-hued lobes turning slowly inside it,
            opaque against the branches it feeds. Violet lives at
            strength here and nowhere else. */}
        <G transform={`translate(${core.x} ${core.y}) scale(${breathe}) translate(${-core.x} ${-core.y})`}>
          <G transform={`rotate(${spin} ${core.x} ${core.y})`}>
            <Ellipse cx={core.x - coreRadius * .36} cy={core.y - coreRadius * .2} rx={coreRadius * .66} ry={coreRadius * .42}
              fill={CORE_HUES[0]} opacity={.92} transform={`rotate(-24 ${core.x - coreRadius * .36} ${core.y - coreRadius * .2})`} />
            <Ellipse cx={core.x + coreRadius * .38} cy={core.y + coreRadius * .26} rx={coreRadius * .6} ry={coreRadius * .38}
              fill={CORE_HUES[2]} opacity={.85} transform={`rotate(31 ${core.x + coreRadius * .38} ${core.y + coreRadius * .26})`} />
            <Ellipse cx={core.x + coreRadius * .1} cy={core.y - coreRadius * .44} rx={coreRadius * .5} ry={coreRadius * .3}
              fill={CORE_HUES[1]} opacity={.84} transform={`rotate(12 ${core.x + coreRadius * .1} ${core.y - coreRadius * .44})`} />
          </G>
          <G transform={`rotate(${-spin * 1.45} ${core.x} ${core.y})`}>
            <Ellipse cx={core.x - coreRadius * .12} cy={core.y + coreRadius * .34} rx={coreRadius * .42} ry={coreRadius * .24}
              fill={CORE_HUES[3]} opacity={.92} transform={`rotate(-38 ${core.x - coreRadius * .12} ${core.y + coreRadius * .34})`} />
            <Ellipse cx={core.x + coreRadius * .3} cy={core.y - coreRadius * .08} rx={coreRadius * .34} ry={coreRadius * .2}
              fill={CORE_HUES[4]} opacity={.72} transform={`rotate(48 ${core.x + coreRadius * .3} ${core.y - coreRadius * .08})`} />
          </G>
          <Circle cx={core.x} cy={core.y} r={coreRadius} fill="url(#atlas-core)" opacity={.86} />
          <Circle cx={core.x - 5} cy={core.y - 6} r={3.4} fill="#FFFFFF" opacity={.76} />
        </G>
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
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: 7, overflow: "hidden", backgroundColor: "rgba(9,10,13,0.74)",
  },
  majorLabel: { color: "#F7F9FB", fontSize: 13, lineHeight: 16 },
  deepLabel: { fontSize: 10, lineHeight: 12 },
  coreLabel: { position: "absolute", width: "50%", alignItems: "center" },
  focusLabel: { fontWeight: "700", fontSize: 14, lineHeight: 17, color: "#EDF1F2" },
});

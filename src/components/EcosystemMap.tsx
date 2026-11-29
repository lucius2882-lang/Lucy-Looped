import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import { buildAtlasNetwork, type AtlasEntry, type Point3 } from "../data/atlas-network";
import { REGIONS } from "../data/ecosystem";
import { SurfaceText as Text } from "./SurfaceText";

const WIDTH = 360;
const HEIGHT = 370;
const CENTER = { x: WIDTH / 2, y: HEIGHT * .5 };
/** The deepest the atlas UI will grow from a focus, matched to what the network can actually grow. */
export const ATLAS_MAX_DEPTH = 4;

/** The hues of the rendered fractal core at the network's heart: the
 *  Mandelbulb colorway, with the vibe reference's luminous violet neural
 *  glow concentrated here — inside the brain, color may be strong. */
const CORE_HUES = ["#A4133C", "#8B5CF6", "#1E9E75", "#4C1D95", "#EFE3C0"];

/** Her gold sparkles (v22, from her own Freeform composition of this
 *  page): large four-point stars with elongated points, drawn around
 *  the brain where she placed them — a tall one at the far left
 *  mid-height, one at top-center-right, a very large one at the far
 *  right spanning mid-height, smaller ones lower-left and lower-right,
 *  a small one upper-left of the core, and a tall thin one dropping
 *  below the core. Coordinates are in the map's 360×370 frame, scaled
 *  from her canvas proportions; the two tallest run off the frame's
 *  edges exactly as hers do. Vector shapes with a soft gold halo —
 *  decoration she art-directed, sitting in the mirror behind the web,
 *  never over a label and never touchable. */
const SPARKLES: { cx: number; cy: number; tall: number; wide: number; phase: number }[] = [
  { cx: 4, cy: 192, tall: 152, wide: 27, phase: 0 },
  { cx: 238, cy: 44, tall: 47, wide: 17, phase: 1.7 },
  { cx: 359, cy: 188, tall: 158, wide: 54, phase: 3.1 },
  { cx: 60, cy: 270, tall: 57, wide: 21, phase: 2.3 },
  { cx: 252, cy: 274, tall: 49, wide: 18, phase: 4.2 },
  { cx: 126, cy: 82, tall: 33, wide: 12, phase: 5.3 },
  { cx: 180, cy: 322, tall: 54, wide: 13, phase: 0.9 },
];

/** A four-point sparkle: long vertical points, shorter horizontal
 *  points, waists pinched toward the center. */
function sparklePath(cx: number, cy: number, tall: number, wide: number) {
  const wx = wide * .15;
  const wy = tall * .15;
  return `M${cx} ${cy - tall}Q${cx + wx} ${cy - wy} ${cx + wide} ${cy}Q${cx + wx} ${cy + wy} ${cx} ${cy + tall}Q${cx - wx} ${cy + wy} ${cx - wide} ${cy}Q${cx - wx} ${cy - wy} ${cx} ${cy - tall}Z`;
}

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

export function EcosystemMap({ focusId, depth, reducedMotion, seed, onSelect }: Props) {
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
    // De-knot (fix 6): once grown, deeper nodes hold a minimum
    // separation from everything already placed except their own
    // parent, so branches radiate cleanly from the core instead of
    // converging into a tangled blob of overlapping dots at center.
    // Deterministic: nodes are placed in breadth-first order, parents
    // first, and children grow from the separated point, so links,
    // dots and labels all agree.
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
  // One generation past the cap stays as faint unlabeled twigs: a promise
  // of more depth, never a fake node.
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

  // Her brain sits BIG at center frame (v22): the core's diameter is
  // over a quarter of the map's width at overview, with the web
  // radiating from it — the composition of her mockup, where the
  // fractal fills the middle of the page and the labels ring its edge.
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
            <Stop offset="0" stopColor="#FFC93D" stopOpacity={.24} />
            <Stop offset=".55" stopColor="#F5B921" stopOpacity={.09} />
            <Stop offset="1" stopColor="#F5B921" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="sparkle-gold" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF3C4" />
            <Stop offset=".38" stopColor="#FFD34D" />
            <Stop offset=".72" stopColor="#F0A51A" />
            <Stop offset="1" stopColor="#9A6206" />
          </LinearGradient>
        </Defs>
        {overview && SPARKLES.map((star, index) => (
          <G key={index} opacity={reducedMotion ? .92 : .8 + .2 * Math.sin(time * 1.35 + star.phase)}>
            <Ellipse cx={star.cx} cy={star.cy} rx={star.wide * 1.7} ry={star.tall * .95} fill="url(#sparkle-halo)" />
            <Path d={sparklePath(star.cx, star.cy, star.tall, star.wide)} fill="url(#sparkle-gold)" />
            <Path d={sparklePath(star.cx, star.cy, star.tall * .46, star.wide * .46)} fill="#FFF7DC" opacity={.55} />
          </G>
        ))}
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
              {level === 1 && <Path d={d} fill="none" stroke="#7C3AED" strokeWidth={11} strokeOpacity={.13} />}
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
        {/* The rendered fractal core: her brain at the center of the web.
            Violet-lit lobes turn slowly inside the gradient sphere,
            opaque against the transparent branches they feed. */}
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

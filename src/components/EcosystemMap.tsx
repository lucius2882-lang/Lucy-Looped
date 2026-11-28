import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from "react-native-svg";
import { buildAtlasNetwork, type AtlasEntry, type Point3 } from "../data/atlas-network";
import { REGIONS } from "../data/ecosystem";
import { SurfaceText as Text } from "./SurfaceText";

const WIDTH = 360;
const HEIGHT = 370;
const CENTER = { x: WIDTH / 2, y: HEIGHT * .47 };

type Props = {
  focusId?: string;
  depth: number;
  reducedMotion: boolean;
  seed: number;
  onSelect: (id: string, regionId?: string) => void;
};
type Camera = Point3 & { scale: number };
type Projected = { x: number; y: number; depth: number };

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

function fitCamera(focus: AtlasEntry, overview: boolean, showLeaves: boolean) {
  const camera = { ...focus.position, scale: Math.min((overview ? 117 : showLeaves ? 96 : 115) / focus.scale, 8.7) };
  const entries = showLeaves ? focus.children.flatMap(child => [child, ...child.children]) : focus.children;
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

function placeLabels<T extends { to: Projected; isChild: boolean }>(limbs: T[]) {
  const occupied: { x: number; y: number; width: number }[] = [];
  return limbs.map(limb => {
    const width = limb.isChild ? 106 : 79;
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
  const showLeaves = !overview && depth === 2;
  const cameraTarget = useMemo(() => fitCamera(focus, overview, showLeaves), [focus, overview, showLeaves]);
  const { camera, time, growth, primaryGrowth } = useFlyTo(cameraTarget, focus.id, reducedMotion);
  const core = project(focus.position, camera, time);
  const limbs = focus.children.flatMap(entry => {
    const tip = mixPoint(core, project(entry.position, camera, time), primaryGrowth);
    const edge = { from: core, to: tip, entry, isChild: true };
    if (!showLeaves) return [edge];
    return [edge, ...entry.children.map(child => ({
      from: tip, to: mixPoint(tip, project(child.position, camera, time), growth),
      entry: child, isChild: false,
    }))];
  });
  const active = placeLabels(limbs.filter(({ to }) => to.x > 22 && to.x < WIDTH - 22 && to.y > 19 && to.y < HEIGHT - 34));
  const regionLinks = overview ? REGIONS.flatMap(region => region.connections
    .filter(id => region.id.localeCompare(id) < 0)
    .map(id => [network.entries.get(region.id)!, network.entries.get(id)!] as const)) : [];
  return (
    <View style={styles.frame} testID="atlas-network">
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Defs>
          <RadialGradient id="atlas-aura">
            <Stop offset="0" stopColor={focus.color} stopOpacity={.31} />
            <Stop offset=".155" stopColor={focus.color} stopOpacity={.18} />
            <Stop offset="1" stopColor={focus.color} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="atlas-core" cx="37%" cy="33%" r="64%">
            <Stop offset="0" stopColor="#F9FFFF" />
            <Stop offset=".28" stopColor={focus.color} />
            <Stop offset=".63" stopColor="#233733" />
            <Stop offset=".83" stopColor="#0A1114" />
            <Stop offset=".98" stopColor={focus.color} stopOpacity={.8} />
            <Stop offset="1" stopColor="#0A1114" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {regionLinks.map(([first, second]) => (
          <Path key={first.id + second.id} d={curve(project(first.position, camera, time), project(second.position, camera, time), .17)}
            stroke="#B3C1D3" strokeWidth={.68} strokeOpacity={.31 * primaryGrowth} fill="none" strokeDasharray="2 5" />
        ))}
        {!showLeaves && limbs.flatMap(({ entry, to }) => entry.children.map((child, index) => {
          const projected = project(child.position, camera, time);
          const tip = mixPoint(to, projected, (overview ? .77 : .35) * primaryGrowth);
          return <G key={child.id} opacity={primaryGrowth * (overview ? .7 : .46)}>
            <Path d={curve(to, tip, index % 2 ? .19 : -.15)} fill="none" stroke={entry.color} strokeWidth={overview ? 1.15 : .78} />
            <Circle cx={tip.x} cy={tip.y} r={overview ? 2.15 : 1.55} fill={entry.color} />
            {overview && child.children.map((leaf, leafIndex) => {
              const leafPosition = project(leaf.position, camera, time);
              const twig = {
                x: tip.x + (leafPosition.x - projected.x) * .66,
                y: tip.y + (leafPosition.y - projected.y) * .66,
                depth: tip.depth,
              };
              return <G key={leaf.id} opacity={.52}>
                <Path d={curve(tip, twig, leafIndex % 2 ? .19 : -.16)} fill="none" stroke={entry.color} strokeWidth={.73} />
                <Circle cx={twig.x} cy={twig.y} r={1.22} fill={entry.color} />
              </G>;
            })}
          </G>;
        }))}
        {limbs.map(({ from, to, entry, isChild }, index) => {
          const reveal = isChild ? primaryGrowth : growth;
          const bend = (index % 2 ? -.15 : .13) * to.depth;
          const d = curve(from, to, bend);
          const mote = mixPoint(from, to, .23 + .54 * (.5 + .5 * Math.sin(time * 1.1 + index * 1.8)));
          const size = (isChild ? 7 : 4.2) * Math.min(1.35, to.depth) * reveal;
          return (
            <G key={entry.id} opacity={reveal} strokeLinecap="round">
              <Path d={d} fill="none" stroke={entry.color} strokeWidth={isChild ? 8 : 4} strokeOpacity={.075} />
              <Path d={d} fill="none" stroke={entry.color} strokeWidth={isChild ? 1.9 : 1.08} strokeOpacity={isChild ? .82 : .57} />
              <Path d={d} fill="none" stroke="#FCFFFF" strokeWidth={.54} strokeOpacity={isChild ? .71 : .34} />
              <Circle cx={mote.x + (from.y - to.y) * bend * .4} cy={mote.y + (to.x - from.x) * bend * .4} r={1.35}
                fill={entry.color} opacity={.85} />
              <Circle cx={to.x} cy={to.y} r={size + 7} fill={entry.color} opacity={.078} />
              <Circle cx={to.x} cy={to.y} r={size} fill="#121519" stroke={entry.color} strokeWidth={1} />
              <Circle cx={to.x - 1} cy={to.y - 1.2} r={size * .38} fill={entry.color} />
            </G>
          );
        })}
        <Circle cx={core.x} cy={core.y} r={overview ? 73 : 62} fill="url(#atlas-aura)" />
        <Circle cx={core.x} cy={core.y} r={overview ? 15 : 12} fill="url(#atlas-core)" />
        <Circle cx={core.x - 3} cy={core.y - 4} r={2.5} fill="#FFFFFF" opacity={.76} />
        {active.filter(item => Math.abs(item.labelY - item.to.y) > 15).map(item => (
          <Path key={item.entry.id + "-label"} d={`M${item.to.x} ${item.to.y}L${item.labelX + item.width / 2} ${item.labelY + 8}`}
            fill="none" stroke={item.entry.color} strokeOpacity={.37} strokeWidth={.7} strokeDasharray="2 2" />
        ))}
      </Svg>
      {!overview && <View pointerEvents="none" style={[styles.coreLabel, { left: `${(core.x / WIDTH) * 100 - 25}%`, top: `${((core.y + 23) / HEIGHT) * 100}%` }]}>
        <Text style={[styles.label, styles.focusLabel]} numberOfLines={2}>{focus.label}</Text>
      </View>}
      {active.map(({ entry, isChild, width, labelX, labelY }) => (
          <Pressable key={entry.id} accessibilityRole="button"
            accessibilityLabel={`${entry.isRegion ? "Explore" : "Open"} ${entry.label}`}
            onPress={() => onSelect(entry.id, entry.regionId)}
            style={[styles.node, {
              opacity: isChild ? primaryGrowth : growth, left: `${labelX / WIDTH * 100}%`, top: `${labelY / HEIGHT * 100}%`, width: `${width / WIDTH * 100}%`,
            }]}>
            {({ pressed }) => <Text style={[styles.label, isChild && styles.majorLabel, pressed && { color: entry.color }]}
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
    paddingHorizontal: 5, paddingVertical: 2, borderRadius: 7, overflow: "hidden", backgroundColor: "#0C0C0DD6",
  },
  majorLabel: { color: "#F7F9FB", fontSize: 13, lineHeight: 16 },
  coreLabel: { position: "absolute", width: "50%", alignItems: "center" },
  focusLabel: { fontWeight: "700", fontSize: 14, lineHeight: 17, color: "#EDF1F2" },
});

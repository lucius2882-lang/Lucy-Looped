import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import LucyScene from "./LucyScene";
import type { Concept, Region } from "../data/ecosystem";

type Props = {
  region: Region;
  rootLabel: string;
  children: Concept[];
  depth: number;
  overview?: boolean;
  zoom?: number;
  reducedMotion: boolean;
  seed: number;
  onSelect: (id: string) => void;
};

type Position = { x: number; y: number };
type Node = Position & { id: string; label: string; color: string; level: 1 | 2 };
type Edge = { from: Position; to: Node };

const WIDTH = 360;
const HEIGHT = 378;
const CENTER = { x: 180, y: 173 };
const SPECTRUM = ["#E5909F", "#92D1E6", "#ECD0A4", "#91CDB1"];

function hash(value: string) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index++) {
    result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  }
  return (result >>> 0) / 4294967296;
}

function drift(id: string, seed: number) {
  const sample = Math.sin((hash(id) + seed) * 43758.5453);
  return sample * 11;
}

function layoutGraph(children: Concept[], showLeaves: boolean, seed: number) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  children.forEach((child, index) => {
    const right = index === 1 || index === 2;
    const bottom = index >= 2;
    const color = SPECTRUM[index % SPECTRUM.length];
    const branch: Node = {
      id: child.id,
      label: child.label,
      color,
      level: 1,
      x: (children.length === 3 && bottom ? CENTER.x : right ? 276 : 84) + drift(child.id, seed),
      y: (bottom ? 271 : 96) + drift(child.id + ":height", seed),
    };
    nodes.push(branch);
    edges.push({
      from: { x: CENTER.x + (branch.x - CENTER.x) * .47, y: CENTER.y + (branch.y - CENTER.y) * .47 },
      to: branch,
    });

    if (!showLeaves) return;

    const outerX = right ? 310 : 50;
    const innerX = right ? 224 : 136;
    const edgeY = bottom ? 331 : 32;
    child.children.forEach((leaf, leafIndex) => {
      // The third leaf sits beside the crystal, with its own label space.
      const leafNode: Node = {
        id: leaf.id,
        label: leaf.label,
        color,
        level: 2,
        x: [outerX, innerX, right ? 314 : 46][leafIndex] + drift(leaf.id, seed) * .39,
        y: [edgeY, edgeY, bottom ? 206 : 159][leafIndex] + drift(leaf.id + ":height", seed) * .42,
      };
      nodes.push(leafNode);
      edges.push({ from: branch, to: leafNode });
    });
  });

  return { nodes, edges };
}

function AtlasNode({ node, onPress }: { node: Node; onPress: () => void }) {
  const primary = node.level === 1;
  const width = primary ? 118 : 82;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${node.label}`}
      onPress={onPress}
      style={[
        styles.node,
        {
          left: `${((node.x - width / 2) / WIDTH) * 100}%`,
          top: `${(node.y / HEIGHT) * 100}%`,
          width: `${(width / WIDTH) * 100}%`,
        },
      ]}
    >
      {({ pressed }) => (
        <>
          <View style={[styles.nodeHalo, primary && styles.branchHalo, { backgroundColor: `${node.color}28` }]}>
            <View style={[styles.nodeGem, primary && styles.branchGem, { borderColor: node.color, backgroundColor: pressed ? node.color : "#131417" }]}>
              <View style={[styles.nodeLight, { backgroundColor: pressed ? "#FFFFFF" : node.color }]} />
            </View>
          </View>
          <Text
            maxFontSizeMultiplier={1.18}
            style={[styles.nodeLabel, primary && styles.branchLabel, pressed && { color: node.color }]}
          >
            {node.label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function EcosystemMap({ region, rootLabel, children, depth, overview = false, zoom = 0, seed, reducedMotion, onSelect }: Props) {
  const { nodes, edges } = useMemo(() => layoutGraph(children, depth > 1, seed), [children, depth, seed]);
  const volume = `0 0 ${WIDTH} ${HEIGHT}`;
  const angle = overview ? 0 : (hash(region.id + ":" + rootLabel) - .5) * 1.7;

  return (
    <View style={styles.frame}>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={volume}
        preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="atlas-volume" cx="50%" cy="45%" rx="57%" ry="49%">
            <Stop offset="0" stopColor={region.color} stopOpacity={0.17} />
            <Stop offset=".62" stopColor={region.color} stopOpacity={0.07} />
            <Stop offset="1" stopColor="#0C0C0D" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={WIDTH} height={HEIGHT} fill="url(#atlas-volume)" />
        {overview && <G fill="none" stroke="#C9F2ED" strokeOpacity={0.19} strokeWidth={.8}>
          <Ellipse cx={CENTER.x} cy={CENTER.y} rx="147" ry="55" originX={180} originY={173} rotation={-20} />
          <Ellipse cx={CENTER.x} cy={CENTER.y} rx="138" ry="61" originX={180} originY={173} rotation={27} strokeDasharray="2 5" />
        </G>}
      </Svg>
      <View style={styles.centerpiece} pointerEvents="none">
        <LucyScene variant="fractal" zoom={zoom} seed={seed} angle={angle} reducedMotion={reducedMotion}
          speaking={false} boundary={0} />
      </View>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%"
        viewBox={volume} preserveAspectRatio="none">
        {overview && <Path d="M36 211C85 258 255 261 319 198" fill="none" stroke="#A7E2DB"
          strokeWidth={.8} strokeOpacity={.35} strokeDasharray="2 6" />}
        {edges.map(({ from, to }) => {
          const midX = from.x + (to.x - from.x) * 0.58;
          const turn = (to.y - from.y) * .24;
          const thread = `M${from.x} ${from.y} C${midX} ${from.y + turn} ${midX} ${to.y - turn} ${to.x} ${to.y}`;
          return (
            <G key={to.id} stroke={to.color}>
              {to.level === 1 && <Circle cx={from.x} cy={from.y} r="3" fill={to.color} fillOpacity={.61} />}
              {to.level === 1 && <Path d={thread} fill="none" strokeWidth={5} strokeOpacity={.16} />}
              <Path d={thread} fill="none" strokeWidth={to.level === 1 ? 1.55 : .9}
                strokeOpacity={to.level === 1 ? .94 : .68} strokeDasharray={to.level === 2 ? "3 3" : undefined} />
            </G>
          );
        })}
      </Svg>
      {nodes.map(node => <AtlasNode key={node.id} node={node} onPress={() => onSelect(node.id)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", maxWidth: 455, aspectRatio: WIDTH / HEIGHT, alignSelf: "center" },
  centerpiece: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  node: { position: "absolute", minHeight: 44, alignItems: "center", paddingHorizontal: 1, marginTop: -12 },
  nodeHalo: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  branchHalo: { width: 30, height: 30, borderRadius: 15, marginTop: -3, marginBottom: -3 },
  nodeGem: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  branchGem: { width: 16, height: 16, borderRadius: 8 },
  nodeLight: { width: 4, height: 4, borderRadius: 2 },
  nodeLabel: {
    color: "#C5D9E0", fontSize: 11, lineHeight: 13, fontWeight: "600", textAlign: "center",
    paddingHorizontal: 5, paddingVertical: 3, borderRadius: 8, overflow: "hidden", backgroundColor: "#101012E6",
  },
  branchLabel: { textShadowColor: "#E9F6FF55", textShadowRadius: 5, textShadowOffset: { width: 0, height: 0 }, color: "#F1F8FA", fontSize: 13, lineHeight: 16, fontWeight: "700" },
});

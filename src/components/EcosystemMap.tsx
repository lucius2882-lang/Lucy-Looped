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
  onSelect: (id: string) => void;
};

type Position = { x: number; y: number };
type Node = Position & { id: string; label: string; color: string; level: 1 | 2 };
type Edge = { from: Position; to: Node };

const WIDTH = 360;
const HEIGHT = 378;
const CENTER = { x: 180, y: 173 };
const SPECTRUM = ["#E5909F", "#92D1E6", "#ECD0A4", "#91CDB1"];

function layoutGraph(children: Concept[], showLeaves: boolean) {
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
      x: children.length === 3 && bottom ? CENTER.x : right ? 268 : 92,
      y: bottom ? 265 : 99,
    };
    nodes.push(branch);
    edges.push({
      from: { x: CENTER.x + (right ? 36 : -36), y: CENTER.y + (bottom ? 30 : -34) },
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
        x: [outerX, innerX, right ? 314 : 46][leafIndex],
        y: [edgeY, edgeY, bottom ? 206 : 159][leafIndex],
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
            <View style={[styles.nodeGem, primary && styles.branchGem, { borderColor: node.color, backgroundColor: pressed ? node.color : "#14212A" }]}>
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

export function EcosystemMap({ region, rootLabel, children, depth, overview = false, zoom = 0, reducedMotion, onSelect }: Props) {
  const { nodes, edges } = useMemo(() => layoutGraph(children, depth > 1), [children, depth]);
  const isLeaf = !overview && children.length === 0;
  const volume = overview ? "0 20 360 320" : isLeaf ? `0 88 ${WIDTH} 172` : `0 0 ${WIDTH} ${HEIGHT}`;

  return (
    <View style={[styles.frame, isLeaf && styles.leafFrame, overview && styles.overviewFrame]}>
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox={volume}
        preserveAspectRatio="none"
      >
        <Defs>
          <RadialGradient id="atlas-volume" cx="50%" cy="46%" rx="53%" ry="53%">
            <Stop offset="0" stopColor={region.color} stopOpacity={0.23} />
            <Stop offset=".58" stopColor="#1F4554" stopOpacity={0.25} />
            <Stop offset="1" stopColor="#101A20" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={WIDTH} height={HEIGHT} fill="url(#atlas-volume)" />
        <G stroke="#8EB9C5" strokeOpacity={0.13} strokeWidth={0.65}>
          {[42, 88, 134, 180, 226, 272, 318].map(x => <Path key={x} d={`M${x} 19V354`} strokeDasharray="1 5" />)}
          {[37, 83, 129, 175, 221, 267, 313, 354].map(y => <Path key={y} d={`M21 ${y}H339`} strokeDasharray="1 5" />)}
          <Circle cx={CENTER.x} cy={CENTER.y} r="70" fill="none" />
          <Circle cx={CENTER.x} cy={CENTER.y} r="90" fill="none" strokeDasharray="2 5" />
          <Ellipse cx={CENTER.x} cy={CENTER.y} rx="119" ry="43" fill="none" originX={180} originY={173} rotation={-21} />
          <Ellipse cx={CENTER.x} cy={CENTER.y} rx="116" ry="37" fill="none" originX={180} originY={173} rotation={30} />
        </G>
        {edges.map(({ from, to }) => {
          const midX = from.x + (to.x - from.x) * 0.58;
          const turn = (to.y - from.y) * 0.24;
          const thread = `M${from.x} ${from.y} C${midX} ${from.y + turn} ${midX} ${to.y - turn} ${to.x} ${to.y}`;
          return (
            <G key={to.id} fill="none" stroke={to.color}>
              {to.level === 1 && <Path d={thread} strokeWidth={5} strokeOpacity={0.10} />}
              <Path d={thread} strokeWidth={to.level === 1 ? 1.7 : 0.9}
                strokeOpacity={to.level === 1 ? 0.92 : 0.61} strokeDasharray={to.level === 2 ? "3 3" : undefined} />
            </G>
          );
        })}
      </Svg>
      <View style={[styles.centerpiece, isLeaf && styles.leafCenterpiece, overview && styles.overviewCenterpiece]} pointerEvents="none">
        <LucyScene variant="fractal" zoom={zoom} reducedMotion={reducedMotion} speaking={false} boundary={0} />
      </View>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%"
        viewBox={volume} preserveAspectRatio="none">
        <Path d="M79 184C102 213 215 244 279 192" fill="none" stroke="#99E5DC"
          strokeWidth={0.95} strokeOpacity={0.68} strokeDasharray="3 5" />
        <Circle cx={236} cy={220} r={2.3} fill="#B4F2E5" fillOpacity={0.86} />
      </Svg>
      {!overview && <View style={[styles.root, isLeaf && styles.leafRoot]} pointerEvents="none">
        <Text maxFontSizeMultiplier={1.18} style={styles.rootLabel}>{rootLabel}</Text>
      </View>}
      {nodes.map(node => <AtlasNode key={node.id} node={node} onPress={() => onSelect(node.id)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%", maxWidth: 455, aspectRatio: WIDTH / HEIGHT, alignSelf: "center",
    backgroundColor: "rgba(8,20,26,0.76)", borderRadius: 21, overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth, borderColor: "#33494E",
  },
  overviewFrame: { aspectRatio: 0.80, backgroundColor: "rgba(8,20,26,0.69)" },
  leafFrame: { aspectRatio: WIDTH / 172 },
  centerpiece: {
    position: "absolute", left: "29%", right: "29%", top: "26%", bottom: "34.46%",
  },
  overviewCenterpiece: { left: "3%", right: "3%", top: "11%", bottom: "16%" },
  leafCenterpiece: { top: "5.2%", bottom: "18%", left: "29%", right: "29%" },
  root: { position: "absolute", left: "28%", right: "28%", top: "61%", alignItems: "center" },
  leafRoot: { top: "77%" },
  rootLabel: {
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, overflow: "hidden",
    color: "#F3FAFC", backgroundColor: "#14262C", fontSize: 12, fontWeight: "700", textAlign: "center",
  },
  node: { position: "absolute", minHeight: 44, alignItems: "center", paddingHorizontal: 1, marginTop: -12 },
  nodeHalo: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  branchHalo: { width: 30, height: 30, borderRadius: 15, marginTop: -3, marginBottom: -3 },
  nodeGem: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  branchGem: { width: 16, height: 16, borderRadius: 8 },
  nodeLight: { width: 4, height: 4, borderRadius: 2 },
  nodeLabel: {
    color: "#C5D9E0", fontSize: 11, lineHeight: 13, fontWeight: "600", textAlign: "center",
    paddingHorizontal: 4, paddingVertical: 2, textShadowColor: "#070E11", textShadowRadius: 3,
  },
  branchLabel: { textShadowColor: "#80C8E7", textShadowRadius: 5, color: "#F1F8FA", fontSize: 13, lineHeight: 16, fontWeight: "700" },
});

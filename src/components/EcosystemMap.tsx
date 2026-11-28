import React, { useMemo } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { GaramondText as Text } from "../typography";
import type { Concept, Region } from "../data/ecosystem";

type Props = {
  region: Region;
  rootLabel: string;
  children: Concept[];
  depth: number;
  onSelect: (id: string) => void;
};

type Position = { x: number; y: number };
type Node = Position & { id: string; label: string; color: string; level: 1 | 2 };
type Edge = { from: Position; to: Node };

const WIDTH = 360;
const HEIGHT = 392;
const CENTER = { x: 180, y: 173 };
const FRACTAL = require("../../assets/atlas-mandelbulb.png");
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
      x: children.length === 3 && bottom ? CENTER.x : right ? 270 : 90,
      y: bottom ? 265 : 99,
    };
    nodes.push(branch);
    edges.push({ from: CENTER, to: branch });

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

export function EcosystemMap({ region, rootLabel, children, depth, onSelect }: Props) {
  const { nodes, edges } = useMemo(() => layoutGraph(children, depth > 1), [children, depth]);
  const isLeaf = children.length === 0;

  return (
    <View style={[styles.frame, isLeaf && styles.leafFrame]}>
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox={isLeaf ? `0 88 ${WIDTH} 172` : `0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
      >
        {edges.map(({ from, to }) => {
          const middleX = (from.x + to.x) / 2;
          const thread = `M${from.x} ${from.y} C${middleX} ${from.y - 18} ${middleX} ${to.y + 18} ${to.x} ${to.y}`;
          return (
            <Path key={to.id} d={thread} fill="none" stroke={to.color}
              strokeWidth={to.level === 1 ? 1.5 : 1} strokeOpacity={0.6} />
          );
        })}
      </Svg>
      <View style={[styles.centerpiece, isLeaf && styles.leafCenterpiece]} pointerEvents="none">
        <View style={[styles.contactShadow, { backgroundColor: region.color }]} />
        <Image source={FRACTAL} style={styles.fractal} resizeMode="contain" accessible={false} />
      </View>

      <View style={[styles.root, isLeaf && styles.leafRoot]} pointerEvents="none">
        <Text maxFontSizeMultiplier={1.18} style={styles.rootLabel}>{rootLabel}</Text>
      </View>
      {nodes.map(node => <AtlasNode key={node.id} node={node} onPress={() => onSelect(node.id)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: WIDTH / HEIGHT,
  },
  leafFrame: { aspectRatio: WIDTH / 172 },
  centerpiece: {
    position: "absolute", left: "50%", top: "44.13%", width: 100, height: 88,
    marginLeft: -50, marginTop: -45, alignItems: "center",
  },
  leafCenterpiece: { top: "49.4%" },
  contactShadow: { position: "absolute", bottom: 4, width: 58, height: 5, borderRadius: 20, opacity: 0.21 },
  fractal: { width: 100, height: 88 },
  root: { position: "absolute", left: "28%", right: "28%", top: "57%", alignItems: "center" },
  leafRoot: { top: "76%" },
  rootLabel: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: "hidden",
    color: "#F2F6FA", fontSize: 16, fontWeight: "700", textAlign: "center",
  },
  node: { position: "absolute", minHeight: 44, alignItems: "center", paddingHorizontal: 1, marginTop: -12 },
  nodeHalo: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  branchHalo: { width: 30, height: 30, borderRadius: 15, marginTop: -3, marginBottom: -3 },
  nodeGem: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  branchGem: { width: 16, height: 16, borderRadius: 8 },
  nodeLight: { width: 4, height: 4, borderRadius: 2 },
  nodeLabel: {
    color: "#E9F0F6", fontSize: 13, lineHeight: 14, fontWeight: "600", textAlign: "center",
    paddingHorizontal: 4, paddingVertical: 2,
  },
  branchLabel: { color: "#F3F8FC", fontSize: 15, lineHeight: 17, fontWeight: "700" },
});

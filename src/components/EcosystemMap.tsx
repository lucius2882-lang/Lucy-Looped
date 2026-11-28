import React, { useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from "react-native-svg";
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
const ATLAS_ART = require("../../assets/atlas.jpg");
const SPECTRUM = ["#BF9AFF", "#81E6F6", "#FFC78E", "#FFAAD9"];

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
            <View style={[styles.nodeGem, primary && styles.branchGem, { borderColor: node.color, backgroundColor: pressed ? node.color : "#180D2D" }]}>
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
      <Image source={ATLAS_ART} style={styles.backdrop} accessible={false} resizeMode="cover" />
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox={isLeaf ? `0 88 ${WIDTH} 172` : `0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="atlasShade" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#090514" stopOpacity="0.68" />
            <Stop offset="0.46" stopColor="#1A1034" stopOpacity="0.38" />
            <Stop offset="1" stopColor="#090514" stopOpacity="0.79" />
          </LinearGradient>
          <RadialGradient id="coreAura">
            <Stop offset="0" stopColor="#FFCE9F" stopOpacity="0.70" />
            <Stop offset="0.40" stopColor="#D693FF" stopOpacity="0.40" />
            <Stop offset="1" stopColor="#8857FF" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="coreFacet" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor="#FFF4CB" />
            <Stop offset="0.41" stopColor="#EDAEF5" />
            <Stop offset="1" stopColor="#6352C7" />
          </LinearGradient>
        </Defs>
        <Rect width={WIDTH} height={HEIGHT} fill="url(#atlasShade)" />
        <Ellipse cx="180" cy="173" rx="154" ry="119" fill="none" stroke="#D5ACFF" strokeOpacity="0.38" strokeDasharray="1 6" />
        <Ellipse cx="180" cy="173" rx="118" ry="91" fill="none" stroke="#E8C1FF" strokeOpacity="0.20" />
        <Circle cx="180" cy="173" r="83" fill="url(#coreAura)" />
        {edges.map(({ from, to }) => {
          const middleX = (from.x + to.x) / 2;
          const thread = `M${from.x} ${from.y} C${middleX} ${from.y - 18} ${middleX} ${to.y + 18} ${to.x} ${to.y}`;
          const wisp = `M${from.x} ${from.y} Q${middleX + 13} ${(from.y + to.y) / 2 + 25} ${to.x} ${to.y}`;
          return (
            <React.Fragment key={to.id}>
              <Path d={wisp} fill="none" stroke={to.color} strokeWidth="1" strokeOpacity="0.43" />
              <Path d={thread} fill="none" stroke={to.color} strokeWidth={to.level === 1 ? 8 : 5} strokeOpacity="0.22" />
              <Path d={thread} fill="none" stroke={to.color} strokeWidth={to.level === 1 ? 1.8 : 1.2} strokeOpacity="0.88" />
            </React.Fragment>
          );
        })}
        <Circle cx="180" cy="173" r="36" fill="#1A0F30" fillOpacity="0.8" stroke={region.color} strokeWidth="1" />
        <Circle cx="180" cy="173" r="29" fill="none" stroke="#FFC99E" strokeOpacity="0.45" strokeDasharray="5 7" />
        <Polygon points="180,144 205,170 180,199 155,170" fill="url(#coreFacet)" stroke="#FFF1DB" strokeWidth="1.2" />
        <Polygon points="180,144 185,170 180,199 168,170" fill="#FFF6E0" fillOpacity="0.45" />
        <Polygon points="180,144 205,170 185,170" fill="#D7B7FF" fillOpacity="0.85" />
        <Path d="M155 170 H205 M180 144 L168 170 L180 199 L185 170 Z" fill="none" stroke="#FFF1D8" strokeOpacity="0.72" strokeWidth="0.8" />
        <Circle cx="180" cy="168" r="3" fill="#FFF7E3" />
      </Svg>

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
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#120C20",
    borderWidth: 1,
    borderColor: "#584368",
  },
  leafFrame: { aspectRatio: WIDTH / 172 },
  backdrop: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  root: { position: "absolute", left: "28%", right: "28%", top: "53.2%", alignItems: "center" },
  leafRoot: { top: "70%" },
  rootLabel: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: "hidden",
    color: "#FFE8C5", backgroundColor: "#170F28", fontSize: 12, fontWeight: "700", textAlign: "center",
  },
  node: { position: "absolute", minHeight: 44, alignItems: "center", paddingHorizontal: 1, marginTop: -12 },
  nodeHalo: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  branchHalo: { width: 30, height: 30, borderRadius: 15, marginTop: -3, marginBottom: -3 },
  nodeGem: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  branchGem: { width: 16, height: 16, borderRadius: 8 },
  nodeLight: { width: 4, height: 4, borderRadius: 2 },
  nodeLabel: {
    color: "#EEE4FC", fontSize: 10, lineHeight: 12, fontWeight: "600", textAlign: "center",
    paddingHorizontal: 4, paddingVertical: 2, borderRadius: 5, overflow: "hidden", backgroundColor: "#150D24",
  },
  branchLabel: { color: "#FFF4FF", fontSize: 12, lineHeight: 14, fontWeight: "700" },
});

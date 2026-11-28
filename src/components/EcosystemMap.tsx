import React, { useMemo } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { Concept, Region } from "../data/ecosystem";

type Props = {
  region: Region;
  rootLabel: string;
  children: Concept[];
  depth: number;
  onSelect: (id: string) => void;
};

type Point = { id: string; label: string; x: number; y: number; level: number; color: string };

const WIDTH = 360;
const HEIGHT = 280;
const CENTER = { x: 180, y: 132 };
const ATLAS_ART = require("../../assets/atlas.jpg");
const SPECTRUM = ["#C6A2FF", "#65E7FF", "#FFD299", "#F8A8F1", "#A7F1D2"];

function shortLabel(value: string): string {
  return value.length > 15 ? `${value.slice(0, 13)}…` : value;
}

export function EcosystemMap({ region, rootLabel, children, depth, onSelect }: Props) {
  const visibleDepth = Math.max(1, Math.min(2, Math.floor(depth)));
  const graph = useMemo(() => {
    const points: Point[] = [];
    const edges: Array<{ from: { x: number; y: number }; to: { x: number; y: number }; key: string; color: string }> = [];
    const count = Math.max(children.length, 1);
    children.forEach((child, index) => {
      const color = SPECTRUM[index % SPECTRUM.length];
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / count;
      const parent = {
        x: CENTER.x + Math.cos(angle) * 61,
        y: CENTER.y + Math.sin(angle) * 61,
      };
      points.push({ id: child.id, label: child.label, ...parent, level: 1, color });
      edges.push({ from: CENTER, to: parent, key: `root-${child.id}`, color });

      if (visibleDepth < 2 || child.children.length === 0) return;
      const spread = Math.min(0.9, (Math.PI * 2 / count) * 0.36);
      child.children.forEach((leaf, leafIndex) => {
        const offset = child.children.length === 1
          ? 0
          : ((leafIndex / (child.children.length - 1)) - 0.5) * spread;
        const leafAngle = angle + offset;
        const point = {
          x: CENTER.x + Math.cos(leafAngle) * 116,
          y: CENTER.y + Math.sin(leafAngle) * 103,
        };
        points.push({ id: leaf.id, label: leaf.label, ...point, level: 2, color });
        edges.push({ from: parent, to: point, key: `${child.id}-${leaf.id}`, color });
      });
    });
    return { points, edges };
  }, [children, visibleDepth]);

  return (
    <View style={styles.frame}>
      <Image source={ATLAS_ART} style={styles.backdrop} accessible={false} resizeMode="cover" />
      <View style={styles.shade} pointerEvents="none" />
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Defs>
          <RadialGradient id="coreAura">
            <Stop offset="0" stopColor="#FFD5AD" stopOpacity="0.72" />
            <Stop offset="0.42" stopColor="#C387FF" stopOpacity="0.38" />
            <Stop offset="1" stopColor="#794DFF" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="coreFacet" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor="#FFF5CD" />
            <Stop offset="0.48" stopColor="#E6A2FF" />
            <Stop offset="1" stopColor="#55379B" />
          </LinearGradient>
        </Defs>
        <Ellipse cx={CENTER.x} cy={CENTER.y} rx="142" ry="111" fill="none" stroke="#CAA7FF" strokeOpacity={0.23} strokeDasharray="2 5" />
        <Ellipse cx={CENTER.x} cy={CENTER.y} rx="92" ry="70" fill="none" stroke="#FFDEAE" strokeOpacity={0.24} />
        <Circle cx={CENTER.x} cy={CENTER.y} r="64" fill="url(#coreAura)" />
        {graph.edges.map(edge => {
          const midX = (edge.from.x + edge.to.x) / 2;
          const midY = (edge.from.y + edge.to.y) / 2;
          const d = `M ${edge.from.x} ${edge.from.y} Q ${midX} ${midY - 16} ${edge.to.x} ${edge.to.y}`;
          return (
            <React.Fragment key={edge.key}>
              <Path d={d} fill="none" stroke={edge.color} strokeWidth={7} strokeOpacity={0.18} strokeLinecap="round" />
              <Path d={d} fill="none" stroke={edge.color} strokeWidth={1.5} strokeOpacity={0.86} strokeLinecap="round" />
            </React.Fragment>
          );
        })}
        <Circle cx={CENTER.x} cy={CENTER.y} r="29" fill="#19102B" fillOpacity="0.8" stroke={region.color} strokeOpacity="0.9" strokeWidth="1" />
        <Polygon points="180,110 199,127 180,155 161,127" fill="url(#coreFacet)" stroke="#FFF1D8" strokeWidth="1" />
        <Path d="M161 127 L199 127 M180 110 L185 127 L180 155 L175 127 Z" fill="none" stroke="#FFF1D8" strokeOpacity="0.8" strokeWidth="0.8" />
        <Rect x={CENTER.x - 65} y={CENTER.y + 32} width="130" height="18" rx="8" fill="#110B20" fillOpacity="0.94" />
        <SvgText x={CENTER.x} y={CENTER.y + 45} fontSize="11" fontWeight="700" fill="#FFDCAD" textAnchor="middle">{shortLabel(rootLabel)}</SvgText>
        {graph.points.map(point => (
          <React.Fragment key={point.id}>
            <Circle cx={point.x} cy={point.y} r={point.level === 1 ? 15 : 11} fill={point.color} fillOpacity="0.24" />
            <Circle cx={point.x} cy={point.y} r={point.level === 1 ? 10 : 7} fill="#120C22" stroke={point.color} strokeWidth="1.4" />
            <Circle cx={point.x} cy={point.y} r={point.level === 1 ? 4 : 3} fill={point.color} />
            <Circle
              cx={point.x}
              cy={point.y}
              r={point.level === 1 ? 18 : 13}
              fill="transparent"
              onPress={() => onSelect(point.id)}
              accessible
              accessibilityLabel={`Open ${point.label}`}
            />
            <SvgText
              x={point.x}
              y={point.y + (point.y < CENTER.y ? -14 : 21)}
              fontSize={point.level === 1 ? 9.5 : 8}
              fontWeight={point.level === 1 ? "600" : "400"}
              fill="#FFF3FF"
              stroke="#130C20"
              strokeWidth="0.45"
              textAnchor="middle"
              onPress={() => onSelect(point.id)}
            >
              {shortLabel(point.label)}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: WIDTH / HEIGHT,
    maxHeight: 440,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#120C20",
    borderWidth: 1,
    borderColor: "#503B65",
  },
  backdrop: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(13,8,24,0.57)" },
});

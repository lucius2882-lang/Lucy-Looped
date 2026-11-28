import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Text as SvgText } from "react-native-svg";
import type { Concept, Region } from "../data/ecosystem";

type Props = {
  region: Region;
  rootLabel: string;
  children: Concept[];
  depth: number;
  onSelect: (id: string) => void;
};

type Point = { id: string; label: string; x: number; y: number; level: number };

const WIDTH = 360;
const HEIGHT = 280;
const CENTER = { x: 180, y: 132 };

function shortLabel(value: string): string {
  return value.length > 15 ? `${value.slice(0, 13)}…` : value;
}

export function EcosystemMap({ region, rootLabel, children, depth, onSelect }: Props) {
  const visibleDepth = Math.max(1, Math.min(2, Math.floor(depth)));
  const graph = useMemo(() => {
    const points: Point[] = [];
    const edges: Array<{ from: { x: number; y: number }; to: { x: number; y: number }; key: string }> = [];
    const count = Math.max(children.length, 1);
    children.forEach((child, index) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / count;
      const parent = {
        x: CENTER.x + Math.cos(angle) * 61,
        y: CENTER.y + Math.sin(angle) * 61,
      };
      points.push({ id: child.id, label: child.label, ...parent, level: 1 });
      edges.push({ from: CENTER, to: parent, key: `root-${child.id}` });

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
        points.push({ id: leaf.id, label: leaf.label, ...point, level: 2 });
        edges.push({ from: parent, to: point, key: `${child.id}-${leaf.id}` });
      });
    });
    return { points, edges };
  }, [children, visibleDepth]);

  return (
    <View style={styles.frame} accessibilityLabel={`Concept relationship map for ${rootLabel}`}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Ellipse cx={CENTER.x} cy={CENTER.y} rx="142" ry="111" fill="none" stroke={region.color} strokeOpacity={0.10} strokeWidth="1" />
        <Ellipse cx={CENTER.x} cy={CENTER.y} rx="92" ry="70" fill="none" stroke={region.color} strokeOpacity={0.12} strokeWidth="1" />
        {graph.edges.map(edge => {
          const midX = (edge.from.x + edge.to.x) / 2;
          const midY = (edge.from.y + edge.to.y) / 2;
          return (
            <Path
              key={edge.key}
              d={`M ${edge.from.x} ${edge.from.y} Q ${midX} ${midY - 7} ${edge.to.x} ${edge.to.y}`}
              fill="none"
              stroke={region.color}
              strokeWidth={edge.key.startsWith("root-") ? 1.8 : 1.2}
              strokeOpacity={edge.key.startsWith("root-") ? 0.58 : 0.36}
              strokeLinecap="round"
            />
          );
        })}
        <Circle cx={CENTER.x} cy={CENTER.y} r="27" fill={region.color} fillOpacity="0.12" stroke={region.color} strokeOpacity="0.72" strokeWidth="1.5" />
        <Circle cx={CENTER.x} cy={CENTER.y} r="4" fill={region.color} />
        <SvgText x={CENTER.x} y={CENTER.y + 43} fontSize="10" fill="#53616A" textAnchor="middle">{shortLabel(rootLabel)}</SvgText>
        {graph.points.map(point => (
          <React.Fragment key={point.id}>
            <Circle
              cx={point.x}
              cy={point.y}
              r={point.level === 1 ? 10 : 7}
              fill={region.color}
              fillOpacity={point.level === 1 ? 0.88 : 0.62}
              stroke="#FFFFFF"
              strokeWidth="1.5"
              onPress={() => onSelect(point.id)}
              accessible
              accessibilityRole="button"
              accessibilityLabel={`Open ${point.label}`}
            />
            <SvgText
              x={point.x}
              y={point.y + (point.y < CENTER.y ? -14 : 21)}
              fontSize={point.level === 1 ? 9.5 : 8}
              fontWeight={point.level === 1 ? "600" : "400"}
              fill="#46545D"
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
    height: 280,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
});

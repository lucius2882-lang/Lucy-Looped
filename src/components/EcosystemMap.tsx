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

type Point = { id: string; label: string; x: number; y: number; level: number; angle: number };

const WIDTH = 360;
const HEIGHT = 280;
const CENTER = { x: 180, y: 132 };

function shortLabel(value: string, max = 15): string {
  return value.length > max ? `${value.slice(0, max - 2).trimEnd()}…` : value;
}

const INK = "#F8F2E9", INK_SOFT = "#DCD3C6", MUTED = "#A69D90", HALO = "#0C0B10";

/** Where a label sits: leaves on the sides read outward from the node, so neighbours never pile up on each other. */
function placeLabel(p: Point) {
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  if (p.level === 2 && Math.abs(cos) > 0.2) {
    return { x: p.x + (cos > 0 ? 10 : -10), y: p.y + 3, anchor: (cos > 0 ? "start" : "end") as "start" | "end" };
  }
  const above = p.level === 1 ? p.y < CENTER.y : sin < 0;
  return { x: p.x, y: p.y + (above ? (p.level === 1 ? -15 : -11) : (p.level === 1 ? 22 : 17)), anchor: "middle" as const };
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
      points.push({ id: child.id, label: child.label, ...parent, level: 1, angle });
      edges.push({ from: CENTER, to: parent, key: `root-${child.id}` });

      if (visibleDepth < 2 || child.children.length === 0) return;
      const spread = Math.min(0.9, (Math.PI * 2 / count) * 0.36);
      child.children.forEach((leaf, leafIndex) => {
        const offset = child.children.length === 1
          ? 0
          : ((leafIndex / (child.children.length - 1)) - 0.5) * spread;
        const leafAngle = angle + offset;
        const point = {
          x: CENTER.x + Math.cos(leafAngle) * 104,
          y: CENTER.y + Math.sin(leafAngle) * 100,
        };
        points.push({ id: leaf.id, label: leaf.label, ...point, level: 2, angle: leafAngle });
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
        <SvgText x={CENTER.x} y={CENTER.y + 43} fontSize="10" fontFamily="Inter_600SemiBold" stroke={HALO} strokeWidth={3}
          strokeLinejoin="round" fill={HALO} textAnchor="middle">{shortLabel(rootLabel, 18)}</SvgText>
        <SvgText x={CENTER.x} y={CENTER.y + 43} fontSize="10" fontFamily="Inter_600SemiBold" fill={INK_SOFT} textAnchor="middle">{shortLabel(rootLabel, 18)}</SvgText>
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
              accessibilityLabel={`Open ${point.label}`}
            />
            {(() => {
              const at = placeLabel(point);
              const text = shortLabel(point.label, point.level === 1 ? 17 : 14);
              const font = point.level === 1 ? "Inter_600SemiBold" : "Inter_500Medium";
              const size = point.level === 1 ? 9.5 : 8;
              return (
                <>
                  <SvgText x={at.x} y={at.y} fontSize={size} fontFamily={font} textAnchor={at.anchor}
                    stroke={HALO} strokeWidth={3} strokeLinejoin="round" fill={HALO}>{text}</SvgText>
                  <SvgText x={at.x} y={at.y} fontSize={size} fontFamily={font} textAnchor={at.anchor}
                    fill={point.level === 1 ? INK : MUTED} onPress={() => onSelect(point.id)}>{text}</SvgText>
                </>
              );
            })()}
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
    backgroundColor: "rgba(255,255,255,0.04)",
  },
});

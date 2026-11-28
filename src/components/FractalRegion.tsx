import React, { useId, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path } from "react-native-svg";
import type { Region } from "../data/ecosystem";

type Props = { region: Region; selected: boolean; depth: number; onPress: () => void };
type Branch = { d: string; opacity: number; width: number };

const SHAPES: Record<Region["form"], string> = {
  mind: "M160 69 C144 52 119 65 122 84 C102 91 108 119 124 124 C117 146 140 159 157 145 C173 161 198 147 194 128 C215 116 206 91 190 86 C191 65 169 57 160 69Z",
  world: "M160 64 C186 64 208 85 208 112 C208 139 186 160 160 160 C134 160 112 139 112 112 C112 85 134 64 160 64Z",
  creation: "M160 54 L173 94 L214 83 L184 113 L214 143 L173 132 L160 172 L147 132 L106 143 L136 113 L106 83 L147 94Z",
  identity: "M160 164 C122 140 102 111 116 82 C128 59 151 70 160 91 C169 70 192 59 204 82 C218 111 198 140 160 164Z",
  knowledge: "M160 83 C139 69 119 70 105 80 L105 145 C124 136 143 139 160 153 C177 139 196 136 215 145 L215 80 C201 70 181 69 160 83Z",
};

function makeBranches(seed: number, depth: number): Branch[] {
  const result: Branch[] = [];
  const safeDepth = Math.max(1, Math.min(4, Math.floor(depth)));
  const random = (n: number) => {
    const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  const grow = (x: number, y: number, angle: number, length: number, level: number, key: number) => {
    if (level <= 0 || length < 3.2) return;
    const bend = (random(key + level * 7) - 0.5) * 0.42;
    const nextAngle = angle + bend;
    const nx = x + Math.cos(nextAngle) * length;
    const ny = y + Math.sin(nextAngle) * length;
    const cx = x + Math.cos(nextAngle - bend * 0.25) * length * 0.52;
    const cy = y + Math.sin(nextAngle - bend * 0.25) * length * 0.52;
    result.push({
      d: `M ${x.toFixed(1)} ${y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`,
      opacity: Math.min(0.78, 0.22 + level * 0.12),
      width: Math.max(0.55, level * 0.58),
    });
    const spread = 0.34 + random(key + 19) * 0.2;
    grow(nx, ny, nextAngle - spread, length * 0.7, level - 1, key * 2 + 1);
    grow(nx, ny, nextAngle + spread, length * 0.7, level - 1, key * 2 + 2);
  };

  // A stable radial seed pattern gives each subject a coherent internal branching field.
  // The clip path below constrains every branch to the subject's recognizable silhouette.
  const roots = 5 + safeDepth * 2;
  for (let i = 0; i < roots; i++) {
    const angle = (Math.PI * 2 * i) / roots - Math.PI / 2;
    const startX = 160 + Math.cos(angle) * 5;
    const startY = 112 + Math.sin(angle) * 5;
    grow(startX, startY, angle + (random(i + 3) - 0.5) * 0.38, 49, safeDepth, i + 1);
  }
  return result;
}

function ShapeClip({ form }: { form: Region["form"] }) {
  if (form === "world") return <Circle cx="160" cy="112" r="48" />;
  return <Path d={SHAPES[form]} />;
}

export function FractalRegion({ region, selected, depth, onPress }: Props) {
  const clipId = `region-fractal-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const safeDepth = Math.max(1, Math.min(4, Math.floor(depth)));
  const branches = useMemo(() => makeBranches(REGION_SEEDS[region.id] ?? 3, safeDepth), [region.id, safeDepth]);
  const stroke = region.color;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${region.label} fractal illustration. Tap to return to the region root.`}
      accessibilityHint="Displays a subject-shaped branching illustration."
      style={[styles.touch, selected && styles.selected]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 320 224">
        <Defs>
          <ClipPath id={clipId}><ShapeClip form={region.form} /></ClipPath>
        </Defs>
        <Circle cx="160" cy="112" r="91" fill={stroke} opacity={selected ? 0.075 : 0.035} />
        <Circle cx="160" cy="112" r="72" fill="none" stroke={stroke} strokeOpacity={selected ? 0.25 : 0.12} strokeWidth={1} />

        {region.form === "mind" && <>
          <Path d={SHAPES.mind} fill="rgba(255,255,255,0.12)" stroke={stroke} strokeWidth={2} strokeOpacity={0.76} />
          <Path d="M160 70 C153 91 169 99 158 113 C147 127 163 136 157 147 M128 88 C145 90 145 104 132 113 M190 88 C174 91 177 105 189 115 M128 126 C143 119 148 131 143 143 M192 126 C178 119 173 132 178 145" fill="none" stroke={stroke} strokeWidth={1.1} strokeOpacity={0.48} />
        </>}
        {region.form === "world" && <>
          <Circle cx="160" cy="112" r="48" fill="rgba(255,255,255,0.12)" stroke={stroke} strokeWidth={2} strokeOpacity={0.76} />
          <Ellipse cx="160" cy="112" rx="22" ry="48" fill="none" stroke={stroke} strokeWidth={1.2} strokeOpacity={0.52} />
          <Path d="M114 98 Q160 115 206 98 M114 126 Q160 109 206 126 M160 64 L160 160" fill="none" stroke={stroke} strokeWidth={1.05} strokeOpacity={0.48} />
        </>}
        {region.form === "creation" && <>
          <Path d={SHAPES.creation} fill="rgba(255,255,255,0.12)" stroke={stroke} strokeWidth={1.8} strokeOpacity={0.76} />
          <Circle cx="160" cy="112" r="13" fill={stroke} fillOpacity={0.12} stroke={stroke} strokeOpacity={0.58} />
        </>}
        {region.form === "identity" && <>
          <Path d={SHAPES.identity} fill="rgba(255,255,255,0.12)" stroke={stroke} strokeWidth={2} strokeOpacity={0.76} />
          <Path d="M160 151 C143 130 136 111 160 83 C184 111 177 130 160 151Z M160 91 L160 159" fill="none" stroke={stroke} strokeWidth={1.1} strokeOpacity={0.5} />
        </>}
        {region.form === "knowledge" && <>
          <Path d={SHAPES.knowledge} fill="rgba(255,255,255,0.12)" stroke={stroke} strokeWidth={2} strokeOpacity={0.76} />
          <Path d="M160 83 L160 153 M116 93 Q137 87 150 98 M116 111 Q137 105 150 116 M170 98 Q188 87 204 93 M170 116 Q188 105 204 111" fill="none" stroke={stroke} strokeWidth={1.05} strokeOpacity={0.5} />
        </>}

        <G clipPath={`url(#${clipId})`}>
          {branches.map((branch, index) => (
            <Path key={index} d={branch.d} fill="none" stroke={stroke} strokeWidth={branch.width} strokeOpacity={branch.opacity} strokeLinecap="round" />
          ))}
        </G>
        <Circle cx="160" cy="112" r="4.2" fill={stroke} />
      </Svg>
      <View style={[styles.index, { backgroundColor: stroke }]} />
    </Pressable>
  );
}

const REGION_SEEDS: Record<string, number> = { mind: 1, world: 2, creation: 3, identity: 4, knowledge: 5 };
const styles = StyleSheet.create({
  touch: { width: "100%", height: 232, borderRadius: 22, overflow: "hidden", borderWidth: 1, borderColor: "transparent", backgroundColor: "rgba(255,255,255,0.05)", alignItems: "center", justifyContent: "center" },
  selected: { borderColor: "rgba(255,255,255,0.55)", backgroundColor: "rgba(255,255,255,0.09)" },
  index: { position: "absolute", bottom: 11, width: 5, height: 5, borderRadius: 4, opacity: 0.8 },
});

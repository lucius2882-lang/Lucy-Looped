import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { BODY_FONT, BODY_FONT_MEDIUM, HEADER_FACE, SUBHEAD_FONT, ink, useFontReady } from "../theme";

/**
 * Type, flat and lit, on web (v29 — the 2026 pass; faces v30 —
 * Grotesk Tech).
 *
 * The gradient-clipped interior and its stack of drop-shadow
 * filters are RETIRED, exactly as the native carve is: headings
 * render flat in the HEADER face (Space Grotesk 700) in a warm
 * near-white with one soft, tight light — a single 2px text-shadow
 * at low alpha hugging the glyphs. Small text takes its role's
 * face (Space Grotesk 500 for `subhead`, Inter 400 for body) with
 * no shadow at all; body text whose style calls for emphasis
 * (fontWeight 500 and up) takes Inter 500. A `subhead` at heading
 * size keeps its face — the role outranks the size. Weights are
 * honest: each role resolves to one real loaded file, never a
 * synthesized weight. (See theme.ts.)
 */

const litFace = {
  color: ink.display,
  textShadow: "0 0 2px rgba(255,252,240,0.16)",
} as const;

/** True when a style's fontWeight asks for medium or heavier. */
function emphasized(weight: TextStyle["fontWeight"]): boolean {
  if (weight === "bold") return true;
  const numeric = typeof weight === "number" ? weight : parseInt(weight ?? "", 10);
  return Number.isFinite(numeric) && numeric >= 500;
}

export function SurfaceText({ style, children, accessibilityRole, subhead, ...props }: TextProps & { subhead?: boolean }) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const heading = ((flat?.fontSize ?? 14) >= 20 || accessibilityRole === "header") && !subhead;
  const face = !fontsReady
    ? undefined
    : heading
      ? HEADER_FACE
      : subhead
        ? SUBHEAD_FONT
        : emphasized(flat?.fontWeight)
          ? BODY_FONT_MEDIUM
          : BODY_FONT;
  return (
    <Text
      {...props}
      accessibilityRole={accessibilityRole}
      style={[style, heading ? litFace : null, face ? { fontFamily: face, fontWeight: "normal" as const } : null]}
    >
      {children}
    </Text>
  );
}

import { StyleSheet, Text, type TextProps } from "react-native";
import { BODY_FONT, HEADER_FACE, SUBHEAD_FONT, ink, useFontReady } from "../theme";

/**
 * Type, flat and lit, on web (v29 — the 2026 pass).
 *
 * The gradient-clipped interior and its stack of drop-shadow
 * filters are RETIRED, exactly as the native carve is: headings
 * render flat in the HEADER face in a warm near-white with one
 * soft, tight light — a single 2px text-shadow at low alpha
 * hugging the glyphs. Small text takes its role's face (Plan De
 * La Maison for `subhead`, Homoarakhn for body) with no shadow
 * at all. A `subhead` at heading size keeps its face — the role
 * outranks the size. (v28 faces — see theme.ts.)
 */

const litFace = {
  color: ink.display,
  textShadow: "0 0 2px rgba(255,252,240,0.16)",
} as const;

export function SurfaceText({ style, children, accessibilityRole, subhead, ...props }: TextProps & { subhead?: boolean }) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style);
  const heading = ((flat?.fontSize ?? 14) >= 20 || accessibilityRole === "header") && !subhead;
  const face = fontsReady ? (heading ? HEADER_FACE : subhead ? SUBHEAD_FONT : BODY_FONT) : undefined;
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

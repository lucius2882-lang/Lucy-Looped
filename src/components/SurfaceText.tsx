import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { BODY_FONT, BODY_FONT_MEDIUM, HEADER_FACE, SUBHEAD_FONT, ink, useFontReady } from "../theme";

/**
 * Type, flat and lit (v29 — the 2026 pass; faces v30 — Grotesk Tech).
 *
 * The recessed carve is RETIRED: no layered glyph copies, no groove
 * shadows, no interior excavation, no glow spill, no glow room.
 * Letterforms carry the design now. Every role renders as a single
 * flat Text in its own face (see theme.ts):
 *
 * - display lettering (fontSize >= 20, or a header) is set in the
 *   HEADER face (Space Grotesk 700), warm near-white, with at most
 *   ONE soft, tight light: a single low-alpha shadow hugging the
 *   glyphs (radius 2, no offset) so the type sits lit against the
 *   black field without doubling or haloing;
 * - small text marked `subhead` takes the SUBHEAD face (Space
 *   Grotesk 500), flat, no shadow at all;
 * - unmarked small text takes the BODY face (Inter 400), flat, no
 *   shadow at all — unless its style calls for emphasis
 *   (fontWeight 500 and up), when it takes Inter 500 instead.
 *
 * A `subhead` at display size keeps the sub-header face — the role
 * outranks the size. Weights are honest: each role resolves to one
 * real loaded file, and an applied face always resets fontWeight
 * to normal rather than letting the platform fake a weight the
 * file does not carry.
 */

const litFace = {
  color: ink.display,
  textShadowColor: "rgba(255,252,240,0.16)",
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 2,
} as const;

/** True when a style's fontWeight asks for medium or heavier. */
function emphasized(weight: TextStyle["fontWeight"]): boolean {
  if (weight === "bold") return true;
  const numeric = typeof weight === "number" ? weight : parseInt(weight ?? "", 10);
  return Number.isFinite(numeric) && numeric >= 500;
}

export function SurfaceText({ style, children, subhead, ...props }: TextProps & { subhead?: boolean }) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const display = ((flat?.fontSize ?? 14) >= 20 || props.accessibilityRole === "header") && !subhead;
  const face = !fontsReady
    ? undefined
    : display
      ? HEADER_FACE
      : subhead
        ? SUBHEAD_FONT
        : emphasized(flat?.fontWeight)
          ? BODY_FONT_MEDIUM
          : BODY_FONT;
  return (
    <Text
      {...props}
      style={[style, display ? litFace : null, face ? { fontFamily: face, fontWeight: "normal" as const } : null]}
    >
      {children}
    </Text>
  );
}

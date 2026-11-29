import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { BODY_FONT, HEADER_FACE, SUBHEAD_FONT, ink, useFontReady } from "../theme";

/**
 * Type, flat and lit (v29 — the 2026 pass).
 *
 * The recessed carve is RETIRED: no layered glyph copies, no groove
 * shadows, no interior excavation, no glow spill, no glow room.
 * Letterforms carry the design now. Every role renders as a single
 * flat Text in its own face (v28, her picks — see theme.ts):
 *
 * - display lettering (fontSize >= 20, or a header) is set in the
 *   HEADER face, warm near-white, with at most ONE soft, tight
 *   light: a single low-alpha shadow hugging the glyphs (radius 2,
 *   no offset) so the type sits lit against the black field without
 *   doubling or haloing;
 * - small text marked `subhead` takes Plan De La Maison, flat, no
 *   shadow at all;
 * - unmarked small text takes Homoarakhn, the body face, flat, no
 *   shadow at all.
 *
 * A `subhead` at display size keeps the sub-header face — the role
 * outranks the size. Both obtained faces are single-weight, so an
 * applied face always resets fontWeight to normal rather than
 * letting the platform fake a bold the font does not carry.
 */

const litFace = {
  color: ink.display,
  textShadowColor: "rgba(255,252,240,0.16)",
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 2,
} as const;

export function SurfaceText({ style, children, subhead, ...props }: TextProps & { subhead?: boolean }) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const display = ((flat?.fontSize ?? 14) >= 20 || props.accessibilityRole === "header") && !subhead;
  const face = fontsReady ? (display ? HEADER_FACE : subhead ? SUBHEAD_FONT : BODY_FONT) : undefined;
  return (
    <Text
      {...props}
      style={[style, display ? litFace : null, face ? { fontFamily: face, fontWeight: "normal" as const } : null]}
    >
      {children}
    </Text>
  );
}

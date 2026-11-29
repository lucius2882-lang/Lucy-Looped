import type { CSSProperties } from "react";
import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { BODY_FONT, HEADER_FACE, SUBHEAD_FONT, useFontReady } from "../theme";

/**
 * Lettering recessed deep into the mirror and lit from within, on web.
 * The browser can do what native cannot: the heading's interior is a
 * real vertical light gradient clipped to the glyphs, travelling deep
 * — dark at the top of the cut, bright at its lit heart, dimming again
 * at the floor — dropped into a dark groove by stacked shadows, with a
 * soft glow spilling slightly out of the letters and feathering into
 * the black. There is no box behind the glyphs and no background fill
 * anywhere; the mirror shows through. The three faces (v28 — see
 * theme.ts): headings are set in the HEADER face once loaded, with
 * the gradient interior clipped to its glyphs exactly as the former
 * display face was treated; small text marked `subhead` takes Plan
 * De La Maison with the groove shadow, and unmarked small text takes
 * Homoarakhn, the body face, so body copy reads recessed rather
 * than raised. A `subhead` at heading size keeps its face and the
 * single-layer groove — the role outranks the size.
 */

const groove = {
  textShadow: "0 -1px 1px #000, -1px 0 0 rgba(0,0,0,.72), 0 1px 0 rgba(187,198,217,.26)",
} as TextStyle;

const interior: CSSProperties = {
  backgroundImage: "linear-gradient(180deg, #565A64 2%, #8E929C 22%, #E9EAF0 42%, #FFFDF4 58%, #E3DCC8 74%, #9BA0AB 90%, #6E727C 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  // The hug standard, web side (v25): the groove shadows sit within
  // a pixel and a half of the glyphs and the spill glow is a tight
  // 6px — light leaking from inside the cut, never a halo standing
  // off the letters. (Was: ±3px groove shadows under a 14px glow.)
  filter: "drop-shadow(0 -1.5px 1px #000) drop-shadow(-0.5px 0 0 #020204) drop-shadow(0 1.5px 0 rgba(120,124,134,.5)) drop-shadow(0 0 6px rgba(255,252,240,.30))",
  textShadow: "none",
};

export function SurfaceText({ style, children, accessibilityRole, subhead, ...props }: TextProps & { subhead?: boolean }) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style);
  const heading = ((flat?.fontSize ?? 14) >= 20 || accessibilityRole === "header") && !subhead;
  const face = fontsReady ? (heading ? HEADER_FACE : subhead ? SUBHEAD_FONT : BODY_FONT) : undefined;
  return (
    <Text {...props} accessibilityRole={accessibilityRole} style={[style, groove, face ? { fontFamily: face } : null]}>
      {heading ? <span style={face ? { ...interior, fontFamily: face } : interior}>{children}</span> : children}
    </Text>
  );
}

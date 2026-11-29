import type { CSSProperties } from "react";
import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { displayFaceForWeight, useFontReady } from "../theme";

/**
 * Lettering recessed deep into the mirror and lit from within, on web.
 * The browser can do what native cannot: the heading's interior is a
 * real vertical light gradient clipped to the glyphs, travelling deep
 * — dark at the top of the cut, bright at its lit heart, dimming again
 * at the floor — dropped into a dark groove by stacked shadows, with a
 * soft glow spilling slightly out of the letters and feathering into
 * the black. There is no box behind the glyphs and no background fill
 * anywhere; the mirror shows through. Headings are set in bundled
 * Playfair Display once loaded; small text marked `serif` takes the
 * same face with the groove shadow, and unmarked small text keeps the
 * system face, so body copy reads recessed rather than raised.
 */

const groove = {
  textShadow: "0 -1px 1px #000, -1px 0 0 rgba(0,0,0,.72), 0 1px 0 rgba(187,198,217,.26)",
} as TextStyle;

const interior: CSSProperties = {
  backgroundImage: "linear-gradient(180deg, #565A64 2%, #8E929C 22%, #E9EAF0 42%, #FFFDF4 58%, #E3DCC8 74%, #9BA0AB 90%, #6E727C 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  filter: "drop-shadow(0 -3px 2px #000) drop-shadow(-1px 0 0 #020204) drop-shadow(0 3px 0 rgba(120,124,134,.55)) drop-shadow(0 0 14px rgba(255,252,240,.34))",
  textShadow: "none",
};

export function SurfaceText({ style, children, accessibilityRole, serif, ...props }: TextProps & { serif?: boolean }) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style);
  const heading = (flat?.fontSize ?? 14) >= 20 || accessibilityRole === "header";
  const face = (heading || serif) && fontsReady ? displayFaceForWeight(flat?.fontWeight) : undefined;
  return (
    <Text {...props} accessibilityRole={accessibilityRole} style={[style, groove, face ? { fontFamily: face } : null]}>
      {heading ? <span style={face ? { ...interior, fontFamily: face } : interior}>{children}</span> : children}
    </Text>
  );
}

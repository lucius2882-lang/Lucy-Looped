import type { CSSProperties } from "react";
import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { displayFaceForWeight, useFontReady } from "../theme";

/**
 * Recessed lettering, lit from within, on web. The browser can do what
 * native cannot: the heading's interior is a real vertical light gradient
 * clipped to the glyphs, dropped into a dark groove by stacked shadows.
 * Headings are set in the bundled EB Garamond once it has loaded; small
 * text keeps the system face and the shallow groove shadow, so body copy
 * reads recessed rather than raised.
 */

const groove = {
  textShadow: "0 -1px 1px #000, -1px 0 0 rgba(0,0,0,.72), 0 1px 0 rgba(187,198,217,.26)",
} as TextStyle;

const interior: CSSProperties = {
  backgroundImage: "linear-gradient(180deg, #7A7E88 10%, #E9EAF0 38%, #FFFDF4 62%, #D8D2C2 88%, #B9BDC8 98%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  filter: "drop-shadow(0 -2px 1px #000) drop-shadow(-1px 0 0 #020204) drop-shadow(0 2px 0 rgba(120,124,134,.55)) drop-shadow(0 0 9px rgba(255,252,240,.30))",
  textShadow: "none",
};

export function SurfaceText({ style, children, accessibilityRole, ...props }: TextProps) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style);
  const heading = (flat?.fontSize ?? 14) >= 20 || accessibilityRole === "header";
  const face = heading && fontsReady ? displayFaceForWeight(flat?.fontWeight) : undefined;
  return (
    <Text {...props} accessibilityRole={accessibilityRole} style={[style, groove, face ? { fontFamily: face } : null]}>
      {heading ? <span style={face ? { ...interior, fontFamily: face } : interior}>{children}</span> : children}
    </Text>
  );
}

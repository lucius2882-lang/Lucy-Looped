import type { CSSProperties } from "react";
import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";

const groove = {
  textShadow: "0 -1px 1px #000, -1px 0 0 rgba(0,0,0,.72), 0 1px 0 rgba(187,198,217,.26)",
} as TextStyle;

const interior: CSSProperties = {
  backgroundImage: "linear-gradient(180deg, #737883 12%, #E5E9EF 39%, #FCFDFF 66%, #CDD2DB 95%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  filter: "drop-shadow(0 -2px 1px #000) drop-shadow(-1px 0 0 #020204) drop-shadow(0 2px 0 #57595F)",
  textShadow: "none",
};

export function SurfaceText({ style, children, accessibilityRole, ...props }: TextProps) {
  const flat = StyleSheet.flatten(style);
  const heading = (flat?.fontSize ?? 14) >= 21 || accessibilityRole === "header";
  return (
    <Text {...props} accessibilityRole={accessibilityRole} style={[style, groove]}>
      {heading ? <span style={interior}>{children}</span> : children}
    </Text>
  );
}

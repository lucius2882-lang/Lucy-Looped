import { StyleSheet, Text, type TextProps } from "react-native";

const face = StyleSheet.create({
  recessed: { textShadowColor: "#000000", textShadowOffset: { width: 0, height: -1 }, textShadowRadius: 1.3 },
  title: { textShadowColor: "#5A5C63", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
});

export function SurfaceText({ style, ...props }: TextProps) {
  const large = (StyleSheet.flatten(style)?.fontSize ?? 14) >= 21 || props.accessibilityRole === "header";
  return <Text {...props} style={[style, large ? face.title : face.recessed]} />;
}

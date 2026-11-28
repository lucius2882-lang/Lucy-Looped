import { StyleSheet, Text, type TextProps } from "react-native";

export function GaramondText({ style, ...props }: TextProps) {
  const weight = StyleSheet.flatten(style)?.fontWeight;
  const weightNumber = weight === "bold" ? 700 : Number(weight ?? 400);
  const fontFamily = weightNumber >= 700 ? "GaramondBold" : weightNumber >= 500 ? "GaramondSemibold" : "Garamond";
  return <Text {...props} style={[style, { fontFamily, fontWeight: "normal" }]} />;
}

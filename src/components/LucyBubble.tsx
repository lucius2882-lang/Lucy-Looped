import { Animated, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import LucyScene from "./LucyScene";
import type { CompanionState } from "../scene/types";

export function LucyBubble({ size, pulse, speaking, boundary, reducedMotion }: CompanionState & {
  size: number;
  pulse: Animated.Value;
}) {
  return (
    <View pointerEvents="none" style={[styles.glass, { width: size, height: size, borderRadius: size / 2 }]}>
      <Svg width="100%" height="100%" viewBox="0 0 120 120" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="aquarium" cx="42%" cy="35%" rx="67%" ry="67%">
            <Stop offset="0%" stopColor="#4A8291" stopOpacity={0.70} />
            <Stop offset="65%" stopColor="#12313F" stopOpacity={0.94} />
            <Stop offset="88%" stopColor="#1E566B" />
            <Stop offset="100%" stopColor="#07141D" />
          </RadialGradient>
        </Defs>
        <Circle cx="60" cy="60" r="59.2" fill="url(#aquarium)" />
        <Ellipse cx="52" cy="94" rx="42" ry="14" fill="#78D5E4" opacity={0.13} rotation={-12} originX={52} originY={94} />
      </Svg>
      <Animated.View style={[styles.water, {
        transform: [
          { translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [2, -3] }) },
          { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ["-8deg", "3deg"] }) },
        ],
      }]} />
      <LucyScene speaking={speaking} boundary={boundary} reducedMotion={reducedMotion} />
      <Svg width="100%" height="100%" viewBox="0 0 120 120" style={StyleSheet.absoluteFill}>
        <Circle cx="60" cy="60" r="58.8" fill="none" stroke="#D4F7FF" strokeOpacity={0.67} strokeWidth="1.2" />
        <Path d="M10 39C18 18 43 6 66 8M15 43C18 35 26 24 33 22" fill="none"
          stroke="#FAFFFF" strokeOpacity={0.78} strokeLinecap="round" strokeWidth="2.2" />
        <Path d="M35 109C53 116 81 114 100 95" fill="none" stroke="#92E7FF" strokeOpacity={0.74}
          strokeLinecap="round" strokeWidth="2.1" />
        <Circle cx="95" cy="23" r="2" fill="#EBFFFF" opacity={0.68} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  glass: {
    alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "#102635",
    boxShadow: "0 6px 18px rgba(0,10,15,0.50), 0 0 13px rgba(113,220,255,0.18)",
  },
  water: {
    position: "absolute", top: "55%", right: "-10%", left: "-10%", bottom: "-12%",
    borderTopLeftRadius: 22, borderTopRightRadius: 28, borderTopWidth: 1,
    borderTopColor: "rgba(222,255,255,0.30)", backgroundColor: "rgba(126,220,242,0.14)",
  },
});

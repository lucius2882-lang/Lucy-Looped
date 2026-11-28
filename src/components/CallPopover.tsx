import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, ScrollView, StyleSheet } from "react-native";
import { glass } from "../theme";

export function CallPopover({ children, reducedMotion, height }: {
  children: ReactNode;
  reducedMotion: boolean;
  height: number;
}) {
  const progress = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reducedMotion) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, { toValue: 1, duration: 185, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [progress, reducedMotion]);
  return (
    <Animated.View style={[styles.panel, {
      opacity: progress,
      transform: [
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [.97, 1] }) },
      ],
    }]}>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: Math.max(172, height * .57) }}>
        {children}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "absolute", right: 12, top: "100%", width: "94%", maxWidth: 348, padding: 10,
    borderRadius: 18, backgroundColor: glass.fillStrong,
    borderWidth: 1, borderColor: glass.edge,
    boxShadow: "0 12px 32px rgba(0,0,0,0.56), inset 0 1px 0 rgba(244,246,250,0.12)",
    zIndex: 5,
  },
});

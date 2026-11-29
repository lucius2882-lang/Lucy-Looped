import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { mirror } from "../theme";

/**
 * The glossy black mirror the whole app floats on. It is coded light, not
 * a picture: a deep black base, the Mandelbulb colorway held inside the
 * glass at almost imperceptible transparency, a whisper of the vibe
 * reference's violet beside them, a fixed diagonal sheen, hard narrow
 * chrome specular lines — the liquid-chrome edge highlights of the
 * reference, kept at whisper strength — and one slow specular sweep that
 * travels the surface like light moving across polished obsidian. When
 * reduced motion is on, the sweep parks mid-surface as a still sheen.
 */
export function MirrorSurface({ reducedMotion }: { reducedMotion: boolean }) {
  const { width, height } = useWindowDimensions();
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) {
      sweep.setValue(0.38);
      return;
    }
    const travel = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 1, duration: 15000, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
        Animated.timing(sweep, { toValue: 0, duration: 15000, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
      ]),
    );
    travel.start();
    return () => travel.stop();
  }, [sweep, reducedMotion]);

  const bandWidth = Math.max(220, width * 0.62);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="mirror-crimson" cx="16" cy="8" r="58" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={mirror.tintCrimson} stopOpacity={0.055} />
            <Stop offset="1" stopColor={mirror.tintCrimson} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="mirror-magenta" cx="82" cy="30" r="52" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={mirror.tintMagenta} stopOpacity={0.042} />
            <Stop offset="1" stopColor={mirror.tintMagenta} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="mirror-emerald" cx="86" cy="92" r="60" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={mirror.tintEmerald} stopOpacity={0.05} />
            <Stop offset="1" stopColor={mirror.tintEmerald} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="mirror-cream" cx="48" cy="-4" r="46" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={mirror.tintCream} stopOpacity={0.034} />
            <Stop offset="1" stopColor={mirror.tintCream} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="mirror-violet" cx="50" cy="14" r="55" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={mirror.tintViolet} stopOpacity={0.026} />
            <Stop offset="1" stopColor={mirror.tintViolet} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="mirror-sheen" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.028} />
            <Stop offset="0.42" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="0.78" stopColor="#FFFFFF" stopOpacity={0.012} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="mirror-chrome" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={mirror.chrome} stopOpacity={0} />
            <Stop offset="0.44" stopColor={mirror.chrome} stopOpacity={0} />
            <Stop offset="0.485" stopColor={mirror.chrome} stopOpacity={0.05} />
            <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.075} />
            <Stop offset="0.515" stopColor={mirror.chrome} stopOpacity={0.045} />
            <Stop offset="0.56" stopColor={mirror.chrome} stopOpacity={0} />
            <Stop offset="0.76" stopColor={mirror.chrome} stopOpacity={0} />
            <Stop offset="0.79" stopColor={mirror.chrome} stopOpacity={0.03} />
            <Stop offset="0.82" stopColor={mirror.chrome} stopOpacity={0} />
            <Stop offset="1" stopColor={mirror.chrome} stopOpacity={0} />
          </LinearGradient>
          <RadialGradient id="mirror-vignette" cx="50" cy="46" r="72" gradientUnits="userSpaceOnUse">
            <Stop offset="0.62" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.34} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={mirror.base} />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-crimson)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-magenta)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-emerald)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-cream)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-violet)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-sheen)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-chrome)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-vignette)" />
      </Svg>
      <Animated.View
        style={[
          styles.sweep,
          {
            width: bandWidth,
            height: Math.max(height * 1.5, 640),
            transform: [
              { translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-bandWidth * 1.15, width * 1.15] }) },
              { rotate: "-16deg" },
            ],
          },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="mirror-sweep" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="0.38" stopColor="#F4F7FF" stopOpacity={0.05} />
              <Stop offset="0.485" stopColor={mirror.chrome} stopOpacity={0.07} />
              <Stop offset="0.52" stopColor="#FFFFFF" stopOpacity={0.12} />
              <Stop offset="0.555" stopColor={mirror.chrome} stopOpacity={0.06} />
              <Stop offset="0.66" stopColor="#F4F7FF" stopOpacity={0.04} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#mirror-sweep)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sweep: { position: "absolute", top: "-25%", left: 0 },
});

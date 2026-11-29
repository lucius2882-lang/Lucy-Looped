import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import type { LucyMood } from "../types";

// Lucy's face of record: the approved v17 master still is her resting
// face, and her motion is the living loop rendered from that same
// still, rebuilt as a seamless loop (its tail crossfades into its
// head, so the end frame meets the start frame).
//
// Both assets are SQUARE crops taken from inside the source bubble's
// disc, carrying a circular alpha matte inscribed in the square —
// opaque inside the disc, transparent outside it, feathered at the
// rim. On native the loop plays as an animated WebP with a real alpha
// channel through expo-image. The scene renders cover-fit at EXACTLY
// 100% inside the glass: the asset is square, the glass is a square
// disc, so cover is an exact fit — her natural aspect, undistorted,
// the whole artwork disc inside the ring and nothing of her clipped.
//
// (v25, her word: "Lucy is too squished in the bubble." The assets
// measure clean — square frames, the matte disc inscribed identically
// in every frame. The squeeze was the scene's own 105% overscan zoom
// inside the circular clip: it pushed her crown and Starry's tip
// against the rim, cropped them there, and tightened her whole figure
// in the frame — compounded whenever the glass's rectangle was not a
// true square. The overscan is gone; the matte's own feathered rim
// carries true artwork to the glass edge, so no hairline gap reads.)
//
// If the animation ever fails to load, her resting face — the alpha
// still — is what remains. Under reduced motion she is still. Both
// assets are bundled with the app and stay on this device; nothing is
// fetched.
const still = require("../../assets/lucy-master-still.webp");
const loopAnim = require("../../assets/lucy-living-loop.webp");

export default function LucyScene({ speaking, reducedMotion }: LucyMood) {
  const [failed, setFailed] = useState(false);

  // Talking is a code-only motion state. The shell drives `speaking`
  // from expo-speech (with word-boundary callbacks); while Lucy is
  // speaking, the bubble leans in with a gentle rise — motion only,
  // and NO zoom: the lean once scaled her up 3.5% as it breathed,
  // one more quiet squeeze on her figure. She rises; she does not
  // swell. No talking video is generated. Reduced motion keeps her
  // still.
  const lean = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (speaking && !reducedMotion) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(lean, { toValue: 1, duration: 1250, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(lean, { toValue: 0, duration: 1250, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      );
      pulse.start();
      return () => { pulse.stop(); };
    }
    Animated.timing(lean, { toValue: 0, duration: 250, useNativeDriver: true }).start();
    return undefined;
  }, [lean, speaking, reducedMotion]);

  return (
    <Animated.View
      style={[styles.wrap, {
        transform: [
          { translateY: lean.interpolate({ inputRange: [0, 1], outputRange: [0, -2.5] }) },
        ],
      }]}
      accessible
      accessibilityLabel="Lucy and her copper starfish companion, Starry"
    >
      <View style={styles.scene}>
        <Image source={still} style={styles.layer} contentFit="cover" accessible={false} />
        {!reducedMotion && !failed && (
          <Image
            source={loopAnim}
            style={styles.layer}
            contentFit="cover"
            autoplay
            onError={() => setFailed(true)}
            accessible={false}
          />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", height: "100%" },
  // No overscan, no transform: the square scene fills the square
  // glass exactly, and cover-fit on a square asset in a square frame
  // is an exact fit — her proportions are the asset's proportions.
  scene: { width: "100%", height: "100%", alignSelf: "center" },
  layer: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

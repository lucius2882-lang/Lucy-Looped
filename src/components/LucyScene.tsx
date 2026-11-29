import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import type { CompanionState } from "../scene/types";

// Lucy's face of record: the approved v17 master still is her resting face,
// and her motion is the living loop rendered from that same still, rebuilt
// as a seamless loop (its tail crossfades into its head, so the end frame
// meets the start frame).
//
// Both assets are SQUARE crops taken from inside the source bubble's disc,
// carrying a circular alpha matte inscribed in the square (opaque inside
// the disc, transparent outside it, feathered at the rim). They render
// with cover-fit at 105% inside the glass, so the artwork meets the
// rim of her glass at every size: no rectangle inside the ring, no
// pillar bands, no black box. (The v20 assets were portrait frames
// squeezed in with contain-fit over a flood-fill matte whose gray
// remnants striped both sides of the artwork — that is gone at the
// source, not papered over.) If the animation ever fails to load, her
// resting face — the alpha still — is what remains. Both assets are
// bundled with the app and stay on this device; nothing is fetched.
const still = require("../../assets/lucy-master-still.webp");
const loopAnim = require("../../assets/lucy-living-loop.webp");

export default function LucyScene({ speaking, reducedMotion }: CompanionState) {
  const [failed, setFailed] = useState(false);

  // Talking is a code-only motion state. App.tsx drives `speaking` from
  // expo-speech (with word-boundary callbacks); while Lucy is speaking,
  // the bubble leans in with a gentle pulse — a lean and a breath,
  // carried by motion only. No talking video is generated. Reduced
  // motion keeps her still.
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
          { scale: lean.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) },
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
  // A whisper of overscan (v22): the scene renders at 105% inside the
  // bubble's circular glass, so the artwork's disc edge passes just
  // beneath the glass rim instead of stopping a rounding-hairline
  // short of it. At every size the artwork meets the ring with nothing
  // between — no gap for any backing tone to show through. The glass's
  // own rounded clip is the only edge; the assets' inscribed matte
  // still keeps the corners empty outside the disc.
  scene: {
    width: "100%", height: "100%", alignSelf: "center",
    transform: [{ scale: 1.05 }],
  },
  layer: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import type { CompanionState } from "../scene/types";

// Lucy's face of record: the approved v17 master still is her resting face,
// keyed to an alpha channel (flood-filled from the black surround) so only
// the glass bubble itself renders — no black box behind it. Her motion is
// the living loop rendered from that same still, rebuilt as a seamless
// loop (its tail crossfades into its head, so the end frame meets the
// start frame).
//
// The motion now carries its own alpha channel on every platform. The
// loop ships as an animated WebP whose black surround was keyed to
// transparency frame by frame (alpha verified at frame level: corners
// fully transparent, figures fully opaque), and expo-image plays it
// natively — SDWebImage's WebP coder on iOS — with nothing behind it:
// no mask, no circular clip, no black backing. The earlier circular
// mask that hid an opaque mp4 inside the glass is gone; the only round
// edge left is the bubble's own glass. If the animation ever fails to
// load, her resting face — the alpha still — is what remains. Both
// assets are bundled with the app and stay on this device; nothing is
// fetched.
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
        <Image source={still} style={styles.layer} contentFit="contain" accessible={false} />
        {!reducedMotion && !failed && (
          <Image
            source={loopAnim}
            style={styles.layer}
            contentFit="contain"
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
  // No clip and no mask: the animation's own alpha is the edge. The
  // scene is scaled a touch past the frame so the bubble disc — about
  // 92% of the source frame — meets the rim of her glass; what falls
  // outside the glass is transparent, not hidden black.
  scene: {
    width: "100%", height: "100%", alignSelf: "center",
    transform: [{ scale: 1.06 }],
  },
  layer: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

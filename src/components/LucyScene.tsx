import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, StyleSheet, View } from "react-native";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import type { CompanionState } from "../scene/types";

// Lucy's face of record: the approved v17 master still is her resting face,
// keyed to an alpha channel (flood-filled from the black surround) so only
// the glass bubble itself renders — no black box behind it. The living loop
// rendered from that same still is her motion, rebuilt as a seamless loop
// (its tail crossfades into its head, so the end frame meets the start
// frame) and shown inside the bubble's circular glass, scaled up so the
// bubble fills its space and the frame's dark rim-fade falls outside the
// glass edge. iOS cannot play an alpha-channel video at a sane bundle
// size (HEVC-alpha is unavailable to this build; ProRes 4444 measured
// ~259 MB for this clip), so on native the motion layer stays opaque
// inside the circular mask while the resting face carries true alpha.
// Both assets are bundled with the app and stay on this device; nothing
// is fetched.
const still = require("../../assets/lucy-master-still.webp");
const loop = require("../../assets/lucy-living-loop.mp4");

export default function LucyScene({ speaking, reducedMotion }: CompanionState) {
  const [failed, setFailed] = useState(false);
  const player = useVideoPlayer(loop, instance => {
    instance.loop = true;
    instance.muted = true;
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });

  useEffect(() => {
    if (status === "error") setFailed(true);
  }, [status]);

  useEffect(() => {
    if (reducedMotion || failed) player.pause();
    else player.play();
  }, [player, reducedMotion, failed]);

  // Talking is a code-only motion state. App.tsx drives `speaking` from
  // expo-speech (with word-boundary callbacks); until now that state was
  // passed into this component and never used. While Lucy is speaking,
  // the bubble now leans in with a gentle pulse — a lean and a breath,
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
        <Image source={still} style={styles.still} resizeMode="contain" accessible={false} />
        {!reducedMotion && !failed && (
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            nativeControls={false}
            accessible={false}
          />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", height: "100%" },
  // The scene fills the glass (was 88%) and is scaled a further 12%: the
  // bubble disc inside the source frame spans ~92% of the frame, so at
  // 112% it overfills the circular glass and the frame's black corners
  // and rim-fade are pushed outside the glass edge. The circular clip
  // (borderRadius + overflow on a square scene) is the mask that keeps
  // the opaque motion layer box-free.
  scene: {
    width: "100%", height: "100%", alignSelf: "center", overflow: "hidden",
    borderRadius: 9999, transform: [{ scale: 1.12 }],
  },
  still: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

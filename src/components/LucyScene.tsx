import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import type { CompanionState } from "../scene/types";

// Lucy's face of record: the approved v17 master still is her resting face,
// and the living loop rendered from that exact still is her motion. Both are
// bundled with the app and stay on this device; nothing is fetched.
const still = require("../../assets/lucy-master-still.webp");
const loop = require("../../assets/lucy-living-loop.mp4");

export default function LucyScene({ reducedMotion }: CompanionState) {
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

  return (
    <View style={styles.scene} accessible accessibilityLabel="Lucy and her copper starfish companion, Starry">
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
  );
}

const styles = StyleSheet.create({
  scene: { width: "88%", height: "88%", alignSelf: "center", overflow: "hidden" },
  still: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

import { useEffect, useRef } from "react";
import { Asset } from "expo-asset";
import { Image, StyleSheet, View } from "react-native";
import type { CompanionState } from "../scene/types";

// Lucy's face of record: the approved v17 master still is her resting face,
// and the living loop rendered from that exact still is her motion. Both are
// bundled with the app and stay on this device; nothing is fetched.
const still = require("../../assets/lucy-master-still.webp");
const loop = require("../../assets/lucy-living-loop.mp4");

export default function LucyScene({ reducedMotion }: CompanionState) {
  const host = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!host.current) return;
    const element = document.createElement("video");
    element.src = Asset.fromModule(loop).uri;
    element.loop = true;
    element.muted = true;
    element.playsInline = true;
    element.autoplay = true;
    element.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none";
    element.addEventListener("error", () => { element.style.display = "none"; });
    host.current.appendChild(element);
    video.current = element;
    return () => {
      element.remove();
      video.current = null;
    };
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (reducedMotion) {
      element.pause();
      element.style.display = "none";
    } else {
      element.style.display = "";
      void element.play().catch(() => { element.style.display = "none"; });
    }
  }, [reducedMotion]);

  return (
    <View style={styles.scene} accessible accessibilityLabel="Lucy and her copper starfish companion, Starry">
      <Image source={still} style={styles.still} resizeMode="contain" accessible={false} />
      <div aria-hidden="true" ref={host} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: "88%", height: "88%", alignSelf: "center", overflow: "hidden" },
  still: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

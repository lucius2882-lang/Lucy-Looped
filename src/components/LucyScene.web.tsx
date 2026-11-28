import { useEffect, useRef } from "react";
import { Asset } from "expo-asset";
import { Image, StyleSheet, View } from "react-native";
import type { CompanionState } from "../scene/types";

// Lucy's face of record: the approved v17 master still is her resting
// face, keyed to an alpha channel so only the glass bubble itself
// renders — no black box behind it. Her motion is the living loop
// rendered from that same still, rebuilt as a seamless loop (its tail
// crossfades into its head, so the end frame meets the start frame).
// On web the loop ships as a VP9 video with a real alpha channel
// (assets/lucy-living-loop.webm, alpha verified by decode), so the
// bubble floats over the surface with true transparency. A browser
// that cannot play the alpha WebM falls back to the seamless mp4, and
// the circular host below masks either source, so no black box can
// appear. The scene is scaled up so the bubble fills its space and
// the frame's dark rim-fade falls outside the glass edge. All assets
// are bundled with the app and stay on this device; nothing is fetched.
const still = require("../../assets/lucy-master-still.webp");
const loopAlpha = require("../../assets/lucy-living-loop.webm");
const loop = require("../../assets/lucy-living-loop.mp4");

export default function LucyScene({ speaking, reducedMotion }: CompanionState) {
  const host = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!host.current) return;
    const element = document.createElement("video");
    element.loop = true;
    element.muted = true;
    element.playsInline = true;
    element.autoplay = true;
    element.style.cssText =
      "position:absolute;left:-6%;top:-6%;width:112%;height:112%;object-fit:contain;pointer-events:none";
    let fellBack = false;
    element.addEventListener("error", () => {
      if (!fellBack) {
        fellBack = true;
        element.src = Asset.fromModule(loop).uri;
        void element.play().catch(() => { element.style.display = "none"; });
      } else {
        element.style.display = "none";
      }
    });
    element.src = Asset.fromModule(loopAlpha).uri;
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

  // Talking is a code-only motion state: while Lucy is speaking
  // (expo-speech in App.tsx drives `speaking`), the living layer leans
  // in gently. No talking video is generated. Reduced motion keeps
  // her still.
  useEffect(() => {
    if (!host.current) return;
    host.current.style.transform =
      speaking && !reducedMotion ? "scale(1.035) translateY(-2.5px)" : "scale(1) translateY(0px)";
  }, [speaking, reducedMotion]);

  return (
    <View style={styles.scene} accessible accessibilityLabel="Lucy and her copper starfish companion, Starry">
      <Image source={still} style={styles.still} resizeMode="contain" accessible={false} />
      <div
        aria-hidden="true"
        ref={host}
        style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          borderRadius: "50%", overflow: "hidden",
          transition: "transform 700ms ease",
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Fills the glass (was 88%) and scales a further 12%, so the bubble
  // disc overfills the circular glass; the circular clip is the mask
  // that keeps the opaque fallback layer box-free.
  scene: {
    width: "100%", height: "100%", alignSelf: "center", overflow: "hidden",
    borderRadius: 9999, transform: [{ scale: 1.12 }],
  },
  still: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

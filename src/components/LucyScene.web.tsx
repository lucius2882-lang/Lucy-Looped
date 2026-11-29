import { useEffect, useRef } from "react";
import { Asset } from "expo-asset";
import { Image, StyleSheet, View } from "react-native";
import type { LucyMood } from "../types";

// Lucy's face of record: the approved v17 master still is her
// resting face, re-keyed for the real bowl (v26) so the figures
// themselves carry the alpha — no dark water, no disc, the
// backdrop showing through the glass around her, the figures
// fitted at 78% of the frame with headroom on every side. Her
// motion is the living loop rendered from that same still,
// rebuilt as a seamless loop (its tail crossfades into its
// head). On web the loop ships as a VP9 video with a real alpha
// channel (assets/lucy-living-loop.webm, alpha_mode=1 verified
// by probe, encoded from the same keyed frames as the native
// animated WebP), so the bowl floats over the surface with true
// transparency — unmasked: nothing clips it and nothing black
// backs it. A browser that cannot play the alpha WebM simply
// keeps her resting face, the alpha still. All assets are
// bundled with the app and stay on this device; nothing is
// fetched.
const still = require("../../assets/lucy-master-still.webp");
const loopAlpha = require("../../assets/lucy-living-loop.webm");

export default function LucyScene({ speaking, reducedMotion }: LucyMood) {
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
      "position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;pointer-events:none";
    element.addEventListener("error", () => { element.style.display = "none"; });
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
  // (expo-speech in the shell drives `speaking`), the living layer
  // leans in gently. No talking video is generated. Reduced motion
  // keeps her still.
  useEffect(() => {
    if (!host.current) return;
    host.current.style.transform =
      speaking && !reducedMotion ? "translateY(-2.5px)" : "translateY(0px)";
  }, [speaking, reducedMotion]);

  return (
    <View style={styles.scene} accessible accessibilityLabel="Lucy and her copper starfish companion, Starry">
      <Image source={still} style={styles.still} resizeMode="cover" accessible={false} />
      <div
        aria-hidden="true"
        ref={host}
        style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          transition: "transform 700ms ease",
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Matching the native scene: the assets are square, the
  // figures keyed to alpha and fitted inside the frame, cover-fit
  // onto the glass at exactly 100% — her natural aspect
  // undistorted, nothing clipped at the rim. (The 105% overscan
  // this once carried was the squeeze she named in v25.)
  scene: { width: "100%", height: "100%", alignSelf: "center" },
  still: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});

import { startCompanions } from "./companions";

import { startFractal } from "./fractal";

const motion = { reducedMotion: true, speaking: false, lastBoundary: 0 };
window.setLucyMotion = ({ speaking, reducedMotion, word }) => {
  motion.speaking = speaking;
  motion.reducedMotion = reducedMotion;
  if (word) motion.lastBoundary = performance.now();
};

const send = value => window.ReactNativeWebView?.postMessage(value);
try {
  const start = document.documentElement.dataset.scene === "fractal" ? startFractal : startCompanions;
  const scene = start(document.getElementById("scene"), {
    image: window.lucyArtwork,
    getState: () => motion,
    onReady: () => send("ready"),
    onError: () => send("fallback"),
  });
  if (!scene) send("fallback");
  window.addEventListener("pagehide", () => scene?.stop(), { once: true });
} catch {
  send("fallback");
}

import { startCompanions } from "./companions";

import { startFractal } from "./fractal";

const motion = { reducedMotion: true, speaking: false, lastBoundary: 0, zoom: 0 };
window.setLucyMotion = ({ speaking, reducedMotion, word, zoom, seed, angle }) => {
  motion.speaking = speaking;
  motion.zoom = zoom;
  motion.seed = seed;
  motion.angle = angle;
  motion.reducedMotion = reducedMotion;
  if (word) motion.lastBoundary = performance.now();
};

const send = value => window.ReactNativeWebView?.postMessage(value);
try {
  const starts = { fractal: startFractal, characters: startCompanions };
  const start = starts[document.documentElement.dataset.scene];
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

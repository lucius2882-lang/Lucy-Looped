import { createContext, useContext } from "react";

/**
 * The settled surface system (her rulings, 2026-11-28):
 * - The app lives on a glossy black mirror with luster. Deep black base,
 *   coded light moving through it, matte allowed at most on edges.
 * - Controls hover over the mirror as glassy black transparency:
 *   translucent dark glass with lit edges, floating, never embedded.
 * - The Mandelbulb colorway (deep crimson/magenta, emerald, cream) exists
 *   across the app only at extremely high transparency, almost
 *   imperceptible — a tint inside the mirror. Inside the fractal brain
 *   the same hues may be opaque.
 * - Display lettering is Playfair Display — the heavy high-contrast
 *   Didone of her wordmark mockup — carved deep into the black and lit
 *   from within, its light spilling slightly out of the cut. The same
 *   serif carries headings, tab labels and card titles; small body copy
 *   stays in the system face, where it reads cleaner at length.
 */

export const mirror = {
  /** The black of the mirror itself. */
  base: "#040405",
  /** Mandelbulb hues, used at whisper opacity outside the fractal tab. */
  tintCrimson: "#A4133C",
  tintMagenta: "#C13584",
  tintEmerald: "#1E9E75",
  tintCream: "#EFE3C0",
  /** The vibe reference's violet, a whisper in the mirror only; its glow
   *  lives at full strength inside the fractal brain, never across the app. */
  tintViolet: "#7C5CD6",
  /** Cool steel white for the mirror's chrome specular highlights. */
  chrome: "#E8EEF7",
};

/** Translucent dark glass for controls that hover over the mirror. */
export const glass = {
  fill: "rgba(15,16,20,0.58)",
  fillStrong: "rgba(13,14,18,0.82)",
  fillSoft: "rgba(255,255,255,0.055)",
  edge: "rgba(240,244,250,0.14)",
  edgeBright: "rgba(244,246,250,0.22)",
  /** The one matte allowance: rims and edges of tiles and cards. */
  rim: "rgba(199,205,216,0.16)",
  shadow: "0 12px 28px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.07)",
  shadowSoft: "0 8px 20px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.06)",
};

/** Recessed type reads dimmer than raised type: light sits inside the cut. */
export const ink = {
  /** Face color of lit display lettering. */
  display: "#ECE9E0",
  primary: "#D9DBE0",
  body: "#ACADB5",
  muted: "#83858E",
  accent: "#F4F1EA",
};

/** Playfair Display faces, bundled from the open-licensed @expo-google-fonts package. */
export const DISPLAY_FONT_MEDIUM = "PlayfairDisplay_500Medium";
export const DISPLAY_FONT = "PlayfairDisplay_700Bold";
export const DISPLAY_FONT_BOLD = "PlayfairDisplay_800ExtraBold";
export const DISPLAY_FONT_BLACK = "PlayfairDisplay_900Black";

/** Picks the bundled Playfair face that matches a requested weight. */
export function displayFaceForWeight(fontWeight?: string | number) {
  const weight = typeof fontWeight === "number" ? fontWeight : Number.parseInt(fontWeight ?? "", 10);
  if (Number.isFinite(weight) && weight >= 850) return DISPLAY_FONT_BLACK;
  if (Number.isFinite(weight) && weight >= 700) return DISPLAY_FONT_BOLD;
  if (Number.isFinite(weight) && weight >= 550) return DISPLAY_FONT;
  return DISPLAY_FONT_MEDIUM;
}

/** True once the bundled Playfair faces are ready (or failed, so text never waits forever). */
export const FontReadyContext = createContext(false);
export function useFontReady() {
  return useContext(FontReadyContext);
}

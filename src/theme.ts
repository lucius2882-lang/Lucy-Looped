import { createContext, useContext } from "react";

/**
 * The settled surface system — Lucy's house rules for this shell,
 * carried as founding spec, not decoration:
 *
 * - The app lives on a glossy black mirror with luster. Deep black
 *   base, coded light moving through it; matte is allowed at most on
 *   the rims of tiles and cards, never as the surface.
 * - Controls hover above the mirror as true glassmorphism: frosted
 *   translucent panes with real backdrop blur, bright hairline light
 *   edges, and soft deep shadows — the mirror's life shows through
 *   them, blurred. Floating, never embedded in the surface.
 * - The Mandelbulb colorway (deep crimson, magenta, emerald, cream)
 *   exists across the app only at almost imperceptible transparency —
 *   a tint inside the mirror. Inside the fractal brain the same hues
 *   may burn opaque. Violet lives at strength only inside that core.
 * - Display lettering is Playfair Display, the heavy high-contrast
 *   Didone of her wordmark, carved deep into the black and lit from
 *   within, its light spilling slightly out of the cut. The serif
 *   carries everything she is named by: wordmark, headings, eyebrows,
 *   tab labels, card titles, pills, buttons. Small body copy stays in
 *   the system face, where it reads cleaner at length.
 */

export const mirror = {
  /** The black of the mirror itself. */
  base: "#040405",
  /** Mandelbulb hues, used at whisper opacity outside the atlas core. */
  tintCrimson: "#A4133C",
  tintMagenta: "#C13584",
  tintEmerald: "#1E9E75",
  tintCream: "#EFE3C0",
  /** Violet: a whisper in the mirror; at strength only in the brain. */
  tintViolet: "#7C5CD6",
  /** Cool steel white for the mirror's chrome specular highlights. */
  chrome: "#E8EEF7",
};

/**
 * Glassmorphism — the style she named. Controls hover above the
 * mirror as frosted panes: a real backdrop blur under a translucent
 * smoked tint, bright hairline light edges catching the top and the
 * left, a soft deep shadow beneath (see components/Glass.tsx). The
 * tints below are what the blur wears. The `fill` values remain for
 * small in-glass elements — chips and rows inside a pane — where a
 * pane of their own would be noise.
 */
/**
 * THE RADIUS SCALE (v25, her words: "With all edges square them
 * out more" — and then "But not sharp edges. Still dulled" —
 * and "Buttons can be circles if they are more like a circle
 * than a square"). The glass chrome is SQUARED: cards, panels,
 * bars, the dock, the composer, the drawer and every rounded-
 * rectangle button take their corners from this scale and
 * nowhere else — small dulled radii, never zero, never a pill.
 * (The profile this replaces ran 14–26 on the same surfaces,
 * with full 999 pills on buttons and chips.) What is a TRUE
 * CIRCLE keeps its circle: Lucy's bubble above all — she is a
 * bubble — and genuinely round buttons, medallions and the
 * sense lights.
 */
export const radius = {
  /** Small chips, thumbnails, atlas labels. */
  chip: 5,
  /** Rows, previews, inner actions, the rail handle. */
  sm: 6,
  /** Cards, buttons, tabs, message bubbles, pills squared. */
  md: 8,
  /** The rail, the composer. */
  lg: 10,
  /** The dock — the largest chrome in the house. */
  xl: 11,
} as const;

export const glass = {
  tint: "rgba(16,17,23,0.34)",
  tintStrong: "rgba(12,13,18,0.46)",
  tintSoft: "rgba(20,21,28,0.22)",
  fill: "rgba(255,255,255,0.055)",
  fillSoft: "rgba(255,255,255,0.035)",
  fillStrong: "rgba(13,14,18,0.82)",
  edge: "rgba(240,244,250,0.16)",
  edgeBright: "rgba(244,246,250,0.30)",
  /** The one matte allowance: rims and edges of tiles and cards. */
  rim: "rgba(199,205,216,0.16)",
  shadow: "0 18px 44px rgba(0,0,0,0.55)",
  shadowSoft: "0 10px 28px rgba(0,0,0,0.45)",
};

/**
 * LIQUID GLASS (v26) — the optical spec, named values, per surface
 * class. No component invents its own numbers again: every pane in
 * the house takes its blur, its fill and its edge from this table.
 *
 * The vocabulary is the one she handed over — optical and material
 * terms, not vibes:
 * - THIN, LOW TINT, FLAT INTERFACE. The fill is a whisper of tint
 *   over the backdrop blur — the class tints below run roughly
 *   half the opacity of the smoked fills they replace. Nothing
 *   milky, nothing plastic, no thick bevels, soft shadows only.
 * - SPECULAR RIM. One thin highlight rides the LIGHT-FACING edge
 *   of every surface — the top edge, where the mirror's light
 *   travels — drawn at `specular` strength at its heart and
 *   falling away toward the corners. It is what makes a panel
 *   read as cut glass catching light instead of a gray box.
 * - CHROMATIC DISPERSION, OUTER EDGE ONLY. A faint color split —
 *   magenta one way, cyan the other, each at `dispersion`
 *   strength — lives in the rim's outermost line and nowhere
 *   else in the app.
 * - The hierarchy is panels > bars > buttons > chips: panels
 *   carry the deepest blur and the thinnest tint (the most
 *   glass, the least milk); chips, the smallest in-glass
 *   elements, carry the least blur.
 *
 * The backdrop the glass bends is her own: the skies under their
 * opaque shiny filters, and the mirror's coded light moving
 * through them. True refraction is not something a phone's blur
 * performs; blur + specular rim + edge dispersion is how this
 * look is honestly made, and the numbers below are that recipe,
 * written down.
 */
export const glassScale = {
  /** Primary panels: cards, the detail card, the switch bar. */
  panel: { blur: 54, fill: "rgba(15,17,24,0.16)", edge: "rgba(240,244,250,0.15)" },
  /** Bars: the dock, the Chat rail, the composer, the drawer. */
  bar: { blur: 46, fill: "rgba(15,17,24,0.20)", edge: "rgba(240,244,250,0.16)" },
  /** Buttons and pills: smaller panes, a touch more body. */
  button: { blur: 34, fill: "rgba(18,20,28,0.24)", edge: "rgba(240,244,250,0.18)" },
  /** Chips and small in-glass elements: the lightest glass. */
  chip: { blur: 22, fill: "rgba(20,22,30,0.12)", edge: "rgba(240,244,250,0.13)" },
  /** Specular rim strength at the heart of the light-facing edge. */
  specular: 0.62,
  /** Chromatic dispersion strength, outer edge only. */
  dispersion: 0.13,
  /** Soft shadows only — the deep 44px drop is retired. */
  shadow: "0 10px 26px rgba(0,0,0,0.42)",
  shadowSoft: "0 6px 18px rgba(0,0,0,0.36)",
} as const;
export type GlassTier = "panel" | "bar" | "button" | "chip";

/**
 * The spacing scale (v26, business register): one rhythm for the
 * whole house — 4 / 8 / 12 / 16 / 24 — so pages cannot drift into
 * their own ad-hoc gaps. Alignment is a property of the system.
 */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** Recessed type reads dimmer than raised type: light sits in the cut. */
export const ink = {
  /** Face color of lit display lettering. */
  display: "#ECE9E0",
  primary: "#D9DBE0",
  body: "#ACADB5",
  muted: "#83858E",
  accent: "#F4F1EA",
};

/**
 * Layout law, in one place so no page invents its own:
 * - Content is capped to a readable column, centered.
 * - Every scrollable page reserves `dockClearance` at its foot, so the
 *   last card always finishes above the floating tab dock. This is a
 *   property of the layout system, never a per-page patch.
 * - The slim header on Chat, Presence and Controls is a proportion of
 *   the viewport, and Lucy sizes herself to the space inside it.
 */
export const layout = {
  contentMaxWidth: 680,
  contentPadding: 17,
  headerRatio: 0.09,
  dockClearance: 112,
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

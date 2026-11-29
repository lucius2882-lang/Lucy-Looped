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
 * - Type is her three faces (v28, her picks, one per role):
 *   HEADERS in Astrenix, SUB-HEADERS in Plan De La Maison, BODY in
 *   Homoarakhn — each carved or grooved into the mirror by
 *   SurfaceText exactly as the single display face was before.
 *   All three are single-weight basic-Latin display faces, and
 *   their limits are stated, never hidden: Astrenix's free file is
 *   the foundry's Demo Italic cut and carries NO digits and only
 *   .,!,- punctuation; Plan's lowercase codepoints draw cap-height
 *   forms (an all-caps face in effect); Homoarakhn's lowercase is
 *   largely cap-height too. A character a face does not carry —
 *   a digit in a header, a ·, ‹, ›, × or — anywhere — falls back
 *   to the system face for that character alone.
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

/**
 * Her three faces, by role (v28). Each constant is the font file's
 * own internal family name, and App.tsx registers the bundled file
 * under exactly that name — iOS resolves fontFamily against the
 * font's real family, so a prettier alias would silently fall back
 * on her phone.
 *
 * Headers: Astrenix by Indotype Foundry (assets/fonts/Astrenix.otf,
 * the package's ItAstrenixDemoItalic file). The source page states
 * "free for PERSONAL USE" / "License: Personal Use Only!" — and
 * the free file is the DEMO Italic cut: true lowercase, no digits,
 * punctuation .,!,- only.
 */
export const HEADER_FACE = "IT ASTRENIX DEMO";
/** Sub-headers: eyebrows, section titles, card titles, labels that act as sub-heads. Plan De La Maison by Southype — "Free for personal use" per the designer's note on the source page. */
export const SUBHEAD_FONT = "Plan De La Maison";
/** Normal text: body copy, messages, descriptions, button labels. Homoarakhn by Southype. */
export const BODY_FONT = "Homoarakhn";

/** True once the bundled faces are ready (or failed, so text never waits forever). */
export const FontReadyContext = createContext(false);
export function useFontReady() {
  return useContext(FontReadyContext);
}

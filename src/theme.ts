import { createContext, useContext } from "react";

/**
 * The settled surface system — Lucy's house rules for this shell,
 * carried as founding spec, not decoration:
 *
 * - The app lives on a true black field (v29 — the 2026 pass).
 *   The mirror's moving light retired: no sweep, no chrome lines,
 *   no vignette. The skies survive only as the faintest texture
 *   under a near-opaque black veil. Lucy's bowl and the atlas are
 *   the only lit objects in the room.
 * - Glass survives only where her hand lands: the dock, the Chat
 *   composer, the Chat rail, the history drawer, the Controls
 *   switch bar, buttons and chips keep frosted glassmorphism
 *   (real backdrop blur, smoked tint, hairline light edges).
 *   Every content surface is flat matte near-black (see `flat`).
 * - The Mandelbulb colorway (deep crimson, magenta, emerald, cream)
 *   exists across the app only at almost imperceptible transparency —
 *   a tint inside the mirror. Inside the fractal brain the same hues
 *   may burn opaque. Violet lives at strength only inside that core.
 * - Type is the Grotesk Tech system (v30, her pick from rendered
 *   specimens, replacing the v28 novelty faces she rejected):
 *   HEADERS in Space Grotesk 700, SUB-HEADERS in Space Grotesk 500,
 *   BODY in Inter 400 with Inter 500 where the design calls for
 *   medium — set FLAT by SurfaceText since v29 (the 2026 pass):
 *   the recessed carve retired, letterforms carry the design,
 *   headers lit by at most one soft tight shadow. Both families
 *   are SIL Open Font License 1.1 with full coverage — lowercase,
 *   digits, apostrophes, ·, —, …, ‹ › — verified glyph by glyph;
 *   no character in her copy needs a fallback face. Weights are
 *   honest: each role resolves to a real loaded file, and no
 *   platform ever fakes a bold (see the face constants below).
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

/**
 * Flat content surfaces (v29 — the 2026 pass). Cards, panels, room
 * cards, detail panels, search/toolbar containers and message
 * bubbles are matte near-black: a solid fill, one hairline border,
 * one soft ambient shadow. No blur, no specular rim, no pooled
 * light. Blur survives only on interactive surfaces (see glass).
 */
export const flat = {
  fill: "#0B0B0E",
  edge: "rgba(240,244,250,0.10)",
  shadow: "0 8px 24px rgba(0,0,0,0.35)",
};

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

/** Flat type on the black field: display near-white, body a step down. */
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
 * The Grotesk Tech faces, by role (v30 — her pick, system A of the
 * specimen sheet). App.tsx registers each bundled TTF under the
 * clear key below, and fontFamily resolves against that key.
 * Every role maps to exactly one real file, so a rendered weight
 * is always a drawn weight, never a synthesized one:
 *
 * - HEADERS: Space Grotesk Bold (assets/fonts/SpaceGrotesk-700.ttf,
 *   OS/2 weight 700).
 * - SUB-HEADERS: Space Grotesk Medium (SpaceGrotesk-500.ttf, 500) —
 *   eyebrows, section titles, card titles, labels that act as
 *   sub-heads. The sub-header role carries this one weight; a
 *   bolder request inside the role still renders this file.
 * - BODY: Inter Regular (Inter-400.ttf, 400) — body copy, messages,
 *   descriptions, inputs. Where a body element's style asks for
 *   emphasis (fontWeight 500 and up), SurfaceText resolves it to
 *   Inter Medium (Inter-500.ttf, 500) instead — see BODY_FONT_MEDIUM.
 *
 * Both families: SIL Open Font License 1.1, served by Google Fonts;
 * coverage verified on the bundled files (full lowercase, digits,
 * ' and ', ·, —, …, ‹, ›, «, »).
 */
export const HEADER_FACE = "SpaceGrotesk-Bold";
/** Sub-headers: eyebrows, section titles, card titles, labels that act as sub-heads. Space Grotesk Medium, the 500 file. */
export const SUBHEAD_FONT = "SpaceGrotesk-Medium";
/** Normal text: body copy, messages, descriptions, button labels, inputs. Inter Regular, the 400 file. */
export const BODY_FONT = "Inter-Regular";
/** Body emphasis: a body element whose style calls for medium or heavier renders this real 500 file (Inter Medium), never a faux bold. */
export const BODY_FONT_MEDIUM = "Inter-Medium";

/** True once the bundled faces are ready (or failed, so text never waits forever). */
export const FontReadyContext = createContext(false);
export function useFontReady() {
  return useContext(FontReadyContext);
}

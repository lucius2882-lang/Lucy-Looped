// The shape of her look once one is installed in private/ (npm run her). Positions are fractions of the square
// clip, so the app needs no pixel sizes. This file says only where things are; her look itself never enters the repo.

/** Her mouth shapes: closed, four openings, then "ee", "oh" and "oo". */
export type MouthShape = "x" | "a1" | "a2" | "a3" | "a4" | "e" | "o" | "u";
export const MOUTH_SHAPES: MouthShape[] = ["x", "a1", "a2", "a3", "a4", "e", "o", "u"];

/**
 * Where her mouth goes, frame by frame, when her head moves as the clip plays: for each frame (at `fps`), how far it
 * has moved from where the mouth's `x`/`y` put it (fractions of the square), how far it has turned (degrees, about
 * the point `px`/`py` of the mouth's rect, in fractions of the rect), and the sheet row that matches the light then.
 */
export type MouthPath = { fps: number; px: number; py: number; dx: number[]; dy: number[]; turn: number[]; row: number[] };

export type HerLook = {
  /** A square clip that loops. */
  clip: number;
  /** The clip's length in seconds; 0 when unknown. */
  loop: number;
  /** A still of the clip's first frame, for small places and while the clip loads. */
  poster?: number;
  /** The middle of her face and a radius that holds it: what the smallest places show. */
  face: { x: number; y: number; r: number };
  /**
   * Her mouth, drawn over the clip while she speaks: one sheet with a column per shape and a row per light (the
   * light on her face changes as the clip plays). `from` gives the second each row starts, unless a `path` says.
   */
  mouth?: { x: number; y: number; w: number; h: number; sheet: number; shapes: MouthShape[]; from: number[]; path?: MouthPath };
};

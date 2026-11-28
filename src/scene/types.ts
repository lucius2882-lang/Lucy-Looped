export type CompanionState = {
  variant?: "characters" | "fractal";
  zoom?: number;
  seed?: number;
  angle?: number;
  speaking: boolean;
  boundary: number;
  reducedMotion: boolean;
};

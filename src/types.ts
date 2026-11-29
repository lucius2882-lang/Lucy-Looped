/**
 * Shared state passed to Lucy's face. `speaking` is driven by
 * expo-speech in the shell; `boundary` counts word boundaries heard
 * during the current utterance; `reducedMotion` stills every layer.
 */
export type LucyMood = {
  speaking: boolean;
  boundary: number;
  reducedMotion: boolean;
};

export type CompanionMotion = {
  zoom?: number;
  seed?: number;
  angle?: number;
  speaking: boolean;
  lastBoundary: number;
  reducedMotion: boolean;
};

export function startCompanions(
  host: HTMLElement,
  options: {
    image: string;
    getState: () => CompanionMotion;
    onReady?: () => void;
    onError?: () => void;
  },
): { stop(): void } | null;

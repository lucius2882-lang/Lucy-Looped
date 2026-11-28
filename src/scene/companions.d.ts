export type CompanionMotion = {
  speaking: boolean;
  lastBoundary: number;
  reducedMotion: boolean;
};

export function startCompanions(
  host: HTMLElement,
  options: {
    getState: () => CompanionMotion;
    onReady?: () => void;
    onError?: () => void;
  },
): { stop(): void } | null;

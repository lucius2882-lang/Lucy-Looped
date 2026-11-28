export type CompanionMotion = {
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

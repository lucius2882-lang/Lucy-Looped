import type { CompanionMotion } from "./companions";

export function startFractal(
  host: HTMLElement,
  options: {
    getState: () => CompanionMotion;
    onReady?: () => void;
    onError?: () => void;
  },
): { stop(): void };

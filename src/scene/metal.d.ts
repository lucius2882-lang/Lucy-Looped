import type { CompanionMotion } from "./companions";

export function startMetal(
  host: HTMLElement,
  options: {
    getState: () => CompanionMotion;
    onReady?: () => void;
    onError?: () => void;
  },
): { stop(): void } | null;

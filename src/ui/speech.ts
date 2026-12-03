import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { MOUTH_SHAPES, type MouthShape } from "../her/types";

// HER MOUTH, FROM HER WORDS: a line of text becomes a run of mouth shapes, timed like speech (about thirteen
// letters a second, with breaths at commas and full stops). It reads the words, not a voice: there is no audio
// here, and nothing listens.

/** How open each shape is, from 0 to 1. It drives the voice ripple and the glow. */
export const OPEN: Record<MouthShape, number> = { x: 0, a1: 0.25, a2: 0.45, a3: 0.75, a4: 1, e: 0.4, o: 0.65, u: 0.4 };

export type Viseme = [MouthShape, number];

/** The mouth shapes for a line, each with how many milliseconds it is held. */
export function visemes(text: string): Viseme[] {
  const out: Viseme[] = [];
  const push = (shape: MouthShape, ms: number) => {
    const last = out[out.length - 1];
    if (last && last[0] === shape) last[1] += ms;
    else out.push([shape, ms]);
  };
  const t = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  let flip = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], n = t[i + 1] ?? "";
    const pair = c + n;
    if (pair === "oo") { push("u", 150); i++; continue; }
    if (pair === "ee" || pair === "ea") { push("e", 150); i++; continue; }
    if (pair === "ou" || pair === "ow") { push("o", 110); push("u", 70); i++; continue; }
    if (pair === "th") { push("a1", 90); i++; continue; }
    if (pair === "sh" || pair === "ch") { push("u", 100); i++; continue; }
    if (c === "a") { flip = !flip; push(flip ? "a3" : "a4", 120); continue; }
    if (c === "e" || c === "i") { push("e", 100); continue; }
    if (c === "o") { push("o", 120); continue; }
    if (c === "u" || c === "w") { push("u", c === "u" ? 100 : 80); continue; }
    if (c === "y") { push(/[a-z]/.test(n) ? "a1" : "e", 80); continue; }
    if (c === "m" || c === "b" || c === "p") { push("x", 80); continue; }
    if (c === "r" || c === "l") { push("a2", 70); continue; }
    if (/[a-z0-9']/.test(c)) { push("a1", 65); continue; }
    if (c === " ") { push("x", 45); continue; }
    if (",;:–—-".includes(c)) { push("x", 200); continue; }
    if (".!?…".includes(c)) { push("x", 340); continue; }
  }
  push("x", 120);
  return out;
}

/** How long a line takes to say, in milliseconds. */
export function speechMs(text: string): number {
  return visemes(text).reduce((sum, [, ms]) => sum + ms, 0);
}

/**
 * Says a line once, whenever `text` or `take` changes. Animated values only, so the view around it does not
 * re-render as the mouth moves: `col` is the shape's column in `order`, `row` the sheet row for the moment in her
 * clip (from `rowAt`), and `level` how open her mouth is. Nothing moves while `enabled` is false.
 */
export function useSpeech({ text, take = 0, enabled, order = MOUTH_SHAPES, rowAt }: {
  text?: string | null; take?: number; enabled: boolean; order?: MouthShape[]; rowAt?: () => number;
}) {
  const col = useRef(new Animated.Value(0)).current;
  const row = useRef(new Animated.Value(0)).current;
  const level = useRef(new Animated.Value(0)).current;
  const [speaking, setSpeaking] = useState(false);
  const rowRef = useRef(rowAt);
  rowRef.current = rowAt;
  useEffect(() => {
    const quiet = () => { setSpeaking(false); Animated.timing(level, { toValue: 0, duration: 180, useNativeDriver: false }).start(); };
    if (!text || !enabled) { quiet(); return; }
    const run = visemes(text);
    let i = 0, alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const step = () => {
      if (!alive) return;
      if (i >= run.length) { quiet(); return; }
      const [shape, ms] = run[i++];
      col.setValue(Math.max(0, order.indexOf(shape)));
      if (rowRef.current) row.setValue(rowRef.current());
      Animated.timing(level, { toValue: OPEN[shape], duration: Math.min(90, ms), useNativeDriver: false }).start();
      timer = setTimeout(step, ms);
    };
    setSpeaking(true);
    step();
    return () => { alive = false; if (timer) clearTimeout(timer); };
    // the line is said again only when the words, the take or the permission change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, take, enabled]);
  return { col, row, level, speaking };
}

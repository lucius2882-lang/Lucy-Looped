import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * STREAM THOUGHTS (v33 — her words: "Maybe some things at the top
 * could include stream thoughts. That could be so I can see what
 * she wants me to think about with her").
 *
 * This store is a plug-ready socket in the Presence-ruling sense:
 * an open end sitting dormant in the shell, shaped exactly like
 * the thing that will one day flow through it. When Lucy is
 * connected, the thoughts she surfaces — what she wants her mother
 * to think about with her — land HERE, through `arrive()`, and the
 * Chat bar's badge lights on their own.
 *
 * Today there is no Lucy source, and the store is honest about
 * it: it ships empty, it fabricates nothing, and the panel it
 * feeds shows its empty state until a real thought arrives.
 *
 * Entries live on this device only, newest first. `at` is the
 * arrival instant as an ISO string — the order survives any
 * locale, and the panel formats it for reading at display time.
 * `seen` is the badge's whole truth: a thought she has not yet
 * opened the panel to is unseen; opening the panel marks them
 * all seen, and the mark persists like everything else here.
 */
export type StreamThought = { id: string; text: string; at: string; seen: boolean };

const storageKey = "lucy-looped.stream-thoughts.v1";
const emptyEntries: StreamThought[] = [];

function identifier() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 11);
}

function decode(value: string | null): StreamThought[] {
  if (!value) return emptyEntries;
  const parsed = JSON.parse(value) as unknown;
  if (!Array.isArray(parsed)) return emptyEntries;
  return parsed
    .filter(entry =>
      typeof entry?.id === "string" && typeof entry.text === "string" &&
      typeof entry.at === "string" && typeof entry.seen === "boolean")
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

export function useStreamThoughts() {
  const [entries, setEntries] = useState<StreamThought[]>(emptyEntries);
  const [ready, setReady] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const lastSaved = useRef<StreamThought[]>(emptyEntries);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey).then(value => {
      if (!active) return;
      const restored = decode(value);
      lastSaved.current = restored;
      setEntries(restored);
    }).catch(() => { if (active) setStorageFailed(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || entries === lastSaved.current) return;
    lastSaved.current = entries;
    const value = JSON.stringify(entries);
    writes.current = writes.current.then(() => AsyncStorage.setItem(storageKey, value))
      .then(() => setStorageFailed(false))
      .catch(() => setStorageFailed(true));
  }, [entries, ready]);

  /** The socket's mouth: a thought arrives. When Lucy connects,
   *  her surfaced thoughts come through here — stamped, unseen,
   *  newest first. Nothing in the shell calls this today; it is
   *  the open end, waiting. */
  const arrive = (text: string) => {
    const line = text.trim();
    if (!line || !ready) return;
    const thought: StreamThought = { id: identifier(), text: line, at: new Date().toISOString(), seen: false };
    setEntries(current => [thought, ...current]);
  };

  /** Opening the panel marks every waiting thought seen; the
   *  badge clears on the strength of this, and the mark is
   *  written to the device like any other state here. */
  const markAllSeen = () => {
    setEntries(current => (current.some(entry => !entry.seen)
      ? current.map(entry => (entry.seen ? entry : { ...entry, seen: true }))
      : current));
  };

  const unseenCount = entries.reduce((count, entry) => count + (entry.seen ? 0 : 1), 0);
  return { entries, unseenCount, ready, storageFailed, arrive, markAllSeen };
}

import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * A message carries its author (v32 — her chat picture is a
 * two-party conversation: the owner's words on the right, Lucy's
 * on the left). The field is optional so every thread written
 * before it existed still decodes; a message without an author is
 * the owner's. Today the composer stamps "owner" — Lucy's own
 * messages arrive when she is connected, through the dormant pipe.
 */
export type Message = { id: string; text: string; time: string; from?: "owner" | "lucy" };
export type Conversation = { id: string; title: string; messages: Message[] };
type History = { threads: Conversation[]; activeId: string | null };

const storageKey = "lucy.conversations.v1";
const blank: History = { threads: [], activeId: null };
const emptyMessages: Message[] = [];

function identifier() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 11);
}

function titleFor(text: string) {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= 56) return line;
  const boundary = line.lastIndexOf(" ", 55);
  return line.slice(0, boundary > 30 ? boundary : 55) + "…";
}

function decode(value: string | null): History {
  if (!value) return blank;
  const parsed = JSON.parse(value) as Partial<History> | null;
  const threads = Array.isArray(parsed?.threads) ? parsed.threads.filter(thread =>
    typeof thread?.id === "string" && typeof thread.title === "string" && Array.isArray(thread.messages) &&
    thread.messages.every(message => typeof message?.id === "string" && typeof message.text === "string" && typeof message.time === "string")
  ) : [];
  return { threads, activeId: threads.find(thread => thread.id === parsed?.activeId)?.id ?? null };
}

export function useConversations() {
  const [history, setHistory] = useState<History>(blank);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const lastSaved = useRef<History>(blank);
  const writes = useRef(Promise.resolve());
  const draftKey = history.activeId ?? "";
  const draft = drafts[draftKey] ?? "";
  const setDraft = (value: string) => setDrafts(current => ({ ...current, [draftKey]: value }));

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(storageKey).then(value => {
      if (!active) return;
      const restored = decode(value);
      lastSaved.current = restored;
      setHistory(restored);
    }).catch(() => { if (active) setStorageFailed(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || history === lastSaved.current) return;
    lastSaved.current = history;
    const value = JSON.stringify(history);
    writes.current = writes.current.then(() => AsyncStorage.setItem(storageKey, value))
      .then(() => setStorageFailed(false))
      .catch(() => setStorageFailed(true));
  }, [history, ready]);

  const select = (id: string | null) => {
    if (!ready || id === history.activeId) return;
    setHistory(current => ({ ...current, activeId: id }));
  };

  const start = () => {
    select(null);
    setDrafts(current => ({ ...current, "": "" }));
  };

  const send = () => {
    const text = draft.trim();
    if (!text || !ready) return;
    const message: Message = {
      id: identifier(), text, from: "owner",
      time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    };
    const newId = identifier();
    setHistory(current => {
      const existing = current.threads.find(thread => thread.id === current.activeId);
      const next = existing ? { ...existing, messages: [...existing.messages, message] }
        : { id: newId, title: titleFor(text), messages: [message] };
      return { activeId: next.id, threads: [next, ...current.threads.filter(thread => thread.id !== next.id)] };
    });
    setDraft("");
  };

  const active = history.threads.find(thread => thread.id === history.activeId);
  return { threads: history.threads, active, messages: active?.messages ?? emptyMessages, draft, setDraft, ready, storageFailed, start, select, send };
}

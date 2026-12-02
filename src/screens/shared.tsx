import { C } from "../theme/tokens";
import type { Glyph } from "../ui/kit";
import type { Card } from "../link/house";

/** How each kind of card for your word is named and marked, everywhere it appears. */
export const CARD_KIND: Record<Card["kind"], { g: Glyph; label: string }> = {
  proposal: { g: { f: "feather" }, label: "PROPOSAL" }, idea: { g: { f: "tool" }, label: "WORKSHOP IDEA" },
  gap: { g: { f: "book-open" }, label: "A GAP · READING" }, tray: { g: { f: "inbox" }, label: "FROM YOUR TRAY" },
  outreach: { g: { f: "send" }, label: "OUTREACH" }, review: { g: { f: "eye" }, label: "REVIEW" },
  order: { g: { m: "crown-outline" }, label: "AN ORDER TO CONFIRM" },
};

export function cardChip(c: Card): { g: Glyph; label: string; color: string } {
  return c.severe
    ? { g: { f: "alert-triangle" }, label: "SEVERE · NEEDS A TYPED YES", color: C.warning }
    : { ...CARD_KIND[c.kind], color: C.accent };
}

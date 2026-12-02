// THE LAMP ROOM: smoked glass in a lamp-lit room, read like a control room. Light numerals, mono labels, one ember
// accent for the things you press. The lamps follow the hour; the glass, the type and the ember never change.

export type Period = "morning" | "day" | "golden" | "night";

export type Mood = {
  period: Period;
  greeting: string;
  note: string;
  room: string;      // the top of the room
  roomDeep: string;  // the floor
  lampA: string;     // the pendant lamp, high on the right
  lampB: string;     // the second light, low on the left
  accent: string;    // the ember: meters, the active tab, the thing to press
};

export const MOODS: Record<Period, Mood> = {
  morning: { period: "morning", greeting: "Morning", note: "First light through the blinds.",
             room: "#12100E", roomDeep: "#070606", lampA: "#FFC98A", lampB: "#9CC7AE", accent: "#FF8A3D" },
  day: { period: "day", greeting: "Daylight", note: "The room at full light.",
         room: "#121212", roomDeep: "#070707", lampA: "#F3E3C8", lampB: "#8FB2D6", accent: "#FF8A3D" },
  golden: { period: "golden", greeting: "Golden hour", note: "The lamps come on.",
            room: "#15100C", roomDeep: "#080504", lampA: "#FFA24D", lampB: "#E8743A", accent: "#FF8A3D" },
  night: { period: "night", greeting: "After dark", note: "One lamp on, the city out the window.",
           room: "#0E0D10", roomDeep: "#050506", lampA: "#FFAF63", lampB: "#5D72AD", accent: "#FF8A3D" },
};

export function moodAt(date = new Date()): Mood {
  const hour = date.getHours();
  if (hour >= 5 && hour < 10) return MOODS.morning;
  if (hour >= 10 && hour < 16) return MOODS.day;
  if (hour >= 16 && hour < 20) return MOODS.golden;
  return MOODS.night;
}

export const C = {
  ink: "#F3F0EB",                      // every word that matters
  inkSoft: "#CDC8C1",
  muted: "#948F89",
  faint: "#6F6A65",
  hairline: "rgba(255,255,255,0.07)",
  hairlineStrong: "rgba(255,255,255,0.13)",
  glass: "rgba(34,32,31,0.5)",         // smoked glass, laid over a blur of the room
  glassDeep: "rgba(18,17,17,0.9)",
  well: "rgba(0,0,0,0.26)",            // the darker tiles set into a pane
  accent: "#FF8A3D",                   // ember: the one warm thing you can press
  accentInk: "#1C0F06",                // words written on ember
  her: "#E5B4E4",                      // Lucy's own: the pearl-lilac of her
  cool: "#9DB7E8",                     // information, previews, the night
  // her fractal
  crimson: "#C8334E",
  mint: "#7FD3A0",
  cream: "#EFE6D8",
  // status: reserved for state, always shown with an icon and a word, never as decoration
  good: "#5FD38D",
  warning: "#F2C14E",
  critical: "#FF4D4D",
};

export const EMBER = ["#FFA35C", "#FF8A3D", "#F2702A"] as const;
export const CRITICAL = ["#FF6B6B", "#FF4D4D", "#D9303C"] as const;

export const F = {
  thin: "Inter_200ExtraLight",
  light: "Inter_300Light",
  body: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  mono: "JetBrainsMono_500Medium",
  monoRegular: "JetBrainsMono_400Regular",
};

export const R = { sm: 8, md: 14, lg: 22, xl: 28, pill: 999 };
export const GUTTER = 16;

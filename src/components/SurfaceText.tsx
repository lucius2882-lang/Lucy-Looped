import { StyleSheet, Text, View, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import { displayFaceForWeight, ink, useFontReady } from "../theme";

/**
 * Deeply recessed lettering, lit from within, on native.
 *
 * Native text cannot be gradient-clipped the way the web build clips its
 * interior light, so display lettering is built from honest layers of the
 * same glyphs in the same face, stacked in one wrapper:
 *   1. a lit lower rim, offset well down — the edge of the cut catching light;
 *   2. a dark upper wall, offset up — the shadowed top of the groove;
 *   3. a dark lower wall, offset down — depth under the face;
 *   4. the floor of the cut, darkest, offset furthest — the carve's depth;
 *   5. the face itself, warm cream, carrying a wide soft text shadow so
 *      light spills slightly out of the cut rather than sitting on it —
 *      a leak of light, never a neon halo.
 * The face copy is the only one in flow and the only one VoiceOver reads;
 * the layers beneath it are decorative copies of the same words.
 *
 * Display lettering (fontSize >= 20, or a header) is set in the bundled
 * Playfair Display. Small text marked `serif` (tab labels, card titles)
 * takes the same face at a legible weight with only the shallow groove
 * shadow; unmarked small text keeps the system face and the groove, so
 * body copy reads recessed rather than raised.
 */

const LAYOUT_KEYS: (keyof ViewStyle)[] = [
  "alignSelf", "flex", "flexGrow", "flexShrink", "flexBasis",
  "margin", "marginTop", "marginBottom", "marginLeft", "marginRight",
  "marginHorizontal", "marginVertical", "width", "minWidth", "maxWidth",
  "position", "left", "right", "top", "bottom", "zIndex",
];

const rim: TextStyle = {
  color: "rgba(238,242,248,0.40)",
  textShadowColor: "rgba(255,255,255,0.22)",
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 6,
};
const upperWall: TextStyle = { color: "rgba(0,0,0,0.95)" };
const lowerWall: TextStyle = { color: "rgba(0,0,0,0.85)" };
const cutFloor: TextStyle = { color: "rgba(0,0,0,0.55)" };
const litFace: TextStyle = {
  color: ink.display,
  textShadowColor: "rgba(255,252,240,0.42)",
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 9,
};

/**
 * Room for the glow to feather (fix 2). iOS renders a text shadow only
 * inside its view's own frame, so a glow with no room is sheared off at
 * the frame's edges and reads as a hard-edged rectangle of light around
 * the wordmark. The display wrapper therefore carries padding the
 * shadow can fall off inside, repaid with an equal negative margin so
 * layout never moves: the light now fades radially into the black with
 * no rectangular boundary anywhere. Caller margins still win per-key.
 */
const GLOW_ROOM = 18;
const glowRoom: ViewStyle = { padding: GLOW_ROOM, margin: -GLOW_ROOM };
const groove: TextStyle = {
  textShadowColor: "rgba(0,0,0,0.6)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 1,
};

function splitStyle(flat: TextStyle | undefined) {
  const wrapper: ViewStyle = {};
  const type: TextStyle = {};
  if (!flat) return { wrapper, type };
  for (const [key, value] of Object.entries(flat)) {
    if ((LAYOUT_KEYS as string[]).includes(key)) (wrapper as Record<string, unknown>)[key] = value;
    else (type as Record<string, unknown>)[key] = value;
  }
  return { wrapper, type };
}

export function SurfaceText({ style, children, serif, ...props }: TextProps & { serif?: boolean }) {
  const fontsReady = useFontReady();
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const fontSize = flat?.fontSize ?? 14;
  const display = fontSize >= 20 || props.accessibilityRole === "header";

  if (!display) {
    const face = serif && fontsReady ? displayFaceForWeight(flat?.fontWeight) : undefined;
    return (
      <Text {...props} style={[style, groove, face ? { fontFamily: face, fontWeight: "normal" } : null]}>
        {children}
      </Text>
    );
  }

  const { wrapper, type } = splitStyle(flat);
  const face = fontsReady ? displayFaceForWeight(flat?.fontWeight) : undefined;
  const typeStyle: TextStyle = {
    ...type,
    ...(face ? { fontFamily: face, fontWeight: "normal" } : null),
  };
  const overlay = (extra: TextStyle, dy: number): TextStyle => ({
    ...typeStyle,
    ...extra,
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    transform: [{ translateY: dy }],
  });

  return (
    <View style={[styles.wrap, glowRoom, wrapper]}>
      <Text {...props} accessible={false} importantForAccessibility="no" style={overlay(rim, 2.4)}>{children}</Text>
      <Text {...props} accessible={false} importantForAccessibility="no" style={overlay(upperWall, -1.6)}>{children}</Text>
      <Text {...props} accessible={false} importantForAccessibility="no" style={overlay(lowerWall, 1.6)}>{children}</Text>
      <Text {...props} accessible={false} importantForAccessibility="no" style={overlay(cutFloor, 2.8)}>{children}</Text>
      <Text {...props} style={[typeStyle, litFace]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "relative", flexShrink: 1 },
});

import { StyleSheet, Text, View, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import { displayFaceForWeight, ink, useFontReady } from "../theme";

/**
 * Lettering recessed deep into the mirror and lit from within.
 *
 * Native text cannot be gradient-clipped the way the web build clips
 * its interior light, so display lettering is built from honest layers
 * of the same glyphs in the same face, stacked in one wrapper:
 *   1. a lit lower rim, offset down — the cut's edge catching light;
 *   2. a dark upper wall, offset up — the shadowed top of the groove;
 *   3. a dark lower wall, offset down — depth under the face;
 *   4. the floor of the cut, darkest, offset furthest — the carve;
 *   5. the face itself, warm cream, carrying a wide soft shadow so
 *      light spills slightly out of the cut: a leak, never a halo.
 * The face copy is the only one in flow and the only one VoiceOver
 * reads; the rest are decorative copies of the same words.
 *
 * The wrapper carries GLOW ROOM from the start: iOS renders a text
 * shadow only inside its view's own frame, so a glow with no room is
 * sheared at the frame's edges into a hard rectangle of light. The
 * display wrapper pads the shadow's falloff inside the frame and
 * repays it with an equal negative margin, so the light feathers
 * radially into the black — no rectangular boundary anywhere, and
 * layout never moves. No layer behind the glyphs has a background
 * fill; the mirror shows through everywhere the light is not.
 *
 * Display lettering (fontSize >= 20, or a header) is set in bundled
 * Playfair Display. Small text marked `serif` takes the same face at a
 * legible weight with only the shallow groove shadow; unmarked small
 * text keeps the system face and the groove, so body copy reads
 * recessed rather than raised.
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

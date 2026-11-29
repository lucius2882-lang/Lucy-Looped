import { forwardRef, type ComponentRef, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewProps } from "react-native";
import Svg, { Path } from "react-native-svg";
import { SurfaceText as Text } from "./SurfaceText";
import { FlatPanel, GlassFill } from "./Glass";
import { glass, ink, layout, radius } from "../theme";

/**
 * The shared glass vocabulary of the house. Every control in the app
 * is one of these, so the pages cannot drift apart: frosted panes
 * with real backdrop blur and light-caught edges, floating above the
 * mirror; her three faces by role (theme.ts); and the layout
 * law (centered column, dock clearance) applied by the page shell
 * itself rather than page by page.
 */

/** A stroke icon in the house's single line weight. */
export function Icon({ d, size = 20, color = ink.primary, width = 1.4 }: {
  d: string;
  size?: number;
  color?: string;
  width?: number;
}) {
  return (
    <Svg accessible={false} width={size} height={size} viewBox="0 0 20 20">
      <Path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** The small caps sub-header eyebrow that names a page or a section. */
export function Eyebrow({ children }: { children: string }) {
  return <Text subhead style={styles.eyebrow}>{children.toUpperCase()}</Text>;
}

/** A pill of frosted glass with a body-face label — the house's standard button. */
export function GlassButton({ label, onPress, selected = false, disabled = false, bright = false }: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  bright?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        bright && styles.buttonBright,
        selected && styles.buttonSelected,
        (disabled || pressed) && styles.pressed,
      ]}
    >
      <GlassFill intensity={34} tint={selected ? glass.tintStrong : glass.tintSoft} />
      <Text style={styles.buttonLabel}>{label}</Text>
    </Pressable>
  );
}

/** A wrapping chip of frosted glass, for branches and links. */
export function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
    >
      <GlassFill intensity={26} tint={glass.tintSoft} />
      <Text style={styles.chipLabel}>{label}</Text>
    </Pressable>
  );
}

/** A card: one flat matte panel (v29 — content surfaces carry no blur). */
export function GlassCard({ children, style }: { children: ReactNode; style?: object }) {
  return (
    <FlatPanel radius={radius.md} style={style} contentStyle={styles.cardContent}>
      {children}
    </FlatPanel>
  );
}

/**
 * The page shell for every scrollable page: a centered column whose
 * foot always clears the floating tab dock. The clearance lives here,
 * in the layout system — no page can forget it and no card can be
 * sliced by the dock again.
 */
export const PageScroll = forwardRef<ComponentRef<typeof ScrollView>, ScrollViewProps>(
  function PageScroll({ children, ...props }, ref) {
    return (
      <ScrollView ref={ref} {...props} contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    );
  },
);

const styles = StyleSheet.create({
  eyebrow: { color: ink.accent, fontSize: 14, letterSpacing: 1.3, fontWeight: "700" },
  button: {
    minHeight: 44, justifyContent: "center", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.md, overflow: "hidden",
    borderWidth: 1, borderColor: glass.edge, boxShadow: glass.shadowSoft,
  },
  buttonBright: { borderColor: glass.edgeBright },
  buttonSelected: { borderColor: glass.edgeBright },
  buttonLabel: { color: ink.accent, fontSize: 15, fontWeight: "600", textAlign: "center" },
  chip: {
    minHeight: 44, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: radius.md, overflow: "hidden", borderWidth: 1, borderColor: glass.edge,
  },
  chipLabel: { color: ink.accent, fontSize: 16, fontWeight: "600" },
  cardContent: { paddingHorizontal: 14, paddingVertical: 12 },
  pageContent: {
    width: "100%", maxWidth: layout.contentMaxWidth, alignSelf: "center",
    paddingHorizontal: layout.contentPadding, paddingTop: 12, paddingBottom: layout.dockClearance,
  },
  pressed: { opacity: 0.72 },
});

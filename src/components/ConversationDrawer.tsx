import { useEffect, useRef } from "react";
import { Animated, FlatList, Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { SurfaceText as Text } from "./SurfaceText";
import { glass } from "../theme";
import type { Conversation } from "../data/conversations";

export function ConversationDrawer({ threads, active, reducedMotion, onClose, onCreate, onSelect }: {
  threads: Conversation[];
  active?: string;
  reducedMotion: boolean;
  onClose: () => void;
  onCreate: () => void;
  onSelect: (id: string) => void;
}) {
  const { width } = useWindowDimensions();
  const panelWidth = Math.min(350, Math.round(width * .86));
  const slide = useRef(new Animated.Value(reducedMotion ? 0 : -panelWidth)).current;
  useEffect(() => {
    if (reducedMotion) { slide.setValue(0); return; }
    const enter = Animated.timing(slide, { toValue: 0, duration: 210, useNativeDriver: true });
    enter.start();
    return () => enter.stop();
  }, [reducedMotion, slide]);

  return (
    <Modal transparent visible onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss conversation history" style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[styles.panel, { width: panelWidth, transform: [{ translateX: slide }] }]}>
          <SafeAreaView style={styles.inner}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>Conversations</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close conversation history" style={styles.iconButton} onPress={onClose}>
                <Svg width={19} height={19} viewBox="0 0 20 20"><Path d="M5 5L15 15M15 5L5 15" stroke="#E6E9EC" strokeWidth={1.6} strokeLinecap="round" /></Svg>
              </Pressable>
            </View>
            <Pressable accessibilityRole="button" onPress={onCreate} style={styles.newChat}>
              <Svg width={20} height={20} viewBox="0 0 20 20"><Path d="M5 10H15M10 5V15" stroke="#F4F6F8" strokeWidth={1.7} strokeLinecap="round" /></Svg>
              <Text serif style={styles.action}>New chat</Text>
            </Pressable>
            <FlatList
              data={threads}
              keyExtractor={thread => thread.id}
              extraData={active}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={styles.empty}>Saved chats will appear here.</Text>}
              renderItem={({ item }) => (
                <Pressable accessibilityRole="button" accessibilityState={{ selected: active === item.id }}
                  onPress={() => onSelect(item.id)}
                  style={({ pressed }) => [styles.entry, active === item.id && styles.selected, pressed && styles.pressed]}>
                  <Text numberOfLines={2} style={styles.thread}>{item.title}</Text>
                </Pressable>
              )}
            />
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.66)" },
  panel: {
    height: "100%", backgroundColor: "rgba(12,13,16,0.94)",
    borderRightWidth: 1, borderRightColor: glass.edgeBright,
    boxShadow: "12px 0 38px rgba(0,0,0,0.58)",
  },
  inner: { flex: 1, paddingHorizontal: 16, paddingTop: 10 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 22, fontWeight: "700", color: "#F3F4F6", flexShrink: 1 },
  iconButton: { width: 44, height: 44, justifyContent: "center", alignItems: "center" },
  newChat: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 9, marginVertical: 8 },
  action: { fontSize: 16, color: "#F1F4F7", fontWeight: "600" },
  empty: { fontSize: 14, lineHeight: 21, color: "#B3B5BA", paddingHorizontal: 10, paddingVertical: 12 },
  entry: { minHeight: 48, borderRadius: 12, justifyContent: "center", paddingHorizontal: 10, paddingVertical: 8 },
  selected: { backgroundColor: "rgba(255,255,255,0.09)" },
  pressed: { opacity: .70 },
  thread: { fontSize: 15, lineHeight: 20, color: "#E9EBEE" },
});

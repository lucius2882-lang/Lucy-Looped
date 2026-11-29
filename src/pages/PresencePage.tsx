import { useEffect, useRef, useState } from "react";
import { Alert, Animated, Image, Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import { CameraView } from "expo-camera";
import { SurfaceText as Text } from "../components/SurfaceText";
import { LucyBubble } from "../components/LucyBubble";
import { Eyebrow, GlassButton, GlassCard, PageScroll } from "../components/primitives";
import { useCameraGate, useMicrophone } from "../hooks/useSenses";
import { glass, ink, radius } from "../theme";
import type { LucyMood } from "../types";

function SenseRow({ label, detail, value, disabled = false, onChange }: {
  label: string;
  detail: string;
  value: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.senseRow}>
      <View style={styles.senseCopy}>
        <Text subhead style={styles.senseLabel}>{label}</Text>
        <Text style={styles.senseDetail}>{detail}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: "rgba(255,255,255,0.16)", true: "rgba(255,255,255,0.34)" }}
        thumbColor={value ? ink.accent : "#C9CDD2"}
      />
    </View>
  );
}

/**
 * A sense light: the status read at the top of the page. Lit means
 * its sense is live RIGHT NOW — the light mirrors the same state
 * the switch below drives, nothing else. Dark means off.
 */
function SenseLight({ label, lit, color }: { label: string; lit: boolean; color: string }) {
  return (
    <View style={styles.lightUnit}>
      <View
        accessibilityLabel={`${label} ${lit ? "on" : "off"}`}
        style={[styles.lightDot, lit
          ? { backgroundColor: color, boxShadow: `0 0 10px ${color}, 0 0 22px ${color}` }
          : styles.lightDotOff]}
      />
      <Text style={styles.lightLabel}>{label}</Text>
    </View>
  );
}

/**
 * Presence. This page's face is Lucy herself: big and centered at
 * the top — no slim header rides over this page — with four sense
 * lights beside her, two on each side, mirroring the real state of
 * the microphone, the screen, and the two cameras at a glance.
 * Tapping her starts a call, like every Lucy.
 *
 * There is NO preview mode (v25, her word: "No presence preview
 * mode"). Presence is activated for real or it is off: the
 * activation turns presence on, the senses go live under their
 * switches, and turning presence off stops every sense with it.
 * The senses are REAL, under her switches, by design: the
 * microphone switch records on this device, the camera switches
 * show live views, and the back camera's frame preview and its
 * capture are two separate switches, as she ruled — seeing the
 * frame is one switch, the shutter is another. The screen light
 * reads the screen-share state, which this shell cannot raise yet
 * (screen sharing needs a native broadcast extension), so that
 * light is honestly dark until the extension exists. Everything
 * the app sees or does is destined for Lucy for processing. The
 * open ends are plug-ready and dormant; they connect only on her
 * word.
 */
export function PresencePage({ silentPresence, setSilentPresence, systemSpeak, mood, pulse, onCallLucy, halted, killed, onReport }: {
  silentPresence: boolean;
  setSilentPresence: (value: boolean) => void;
  systemSpeak: (message: string) => void;
  mood: LucyMood;
  pulse: Animated.Value;
  onCallLucy: () => void;
  halted: boolean;
  killed: boolean;
  onReport: (report: { mic: boolean; front: boolean; back: boolean; presenceOn: boolean }) => void;
}) {
  const microphone = useMicrophone();
  const cameraGate = useCameraGate();
  const [presenceOn, setPresenceOn] = useState(false);
  const [frontOn, setFrontOn] = useState(false);
  const [backPreviewOn, setBackPreviewOn] = useState(false);
  const [backCaptureOn, setBackCaptureOn] = useState(false);
  const [frameUri, setFrameUri] = useState<string | null>(null);
  const backCamera = useRef<CameraView>(null);

  const announce = (message: string) => { if (!silentPresence) systemSpeak(message); };

  // The master switches reach this page. PAUSE halts every live
  // sense where it stands — the activation itself survives, so
  // unpausing resumes the house as it was. KILL does all of that
  // and deactivates presence outright; it stays off until she
  // flips the kill switch back and activates presence again.
  const microphoneRef = useRef(microphone);
  microphoneRef.current = microphone;
  useEffect(() => {
    if (!halted) return;
    if (microphoneRef.current.mic) void microphoneRef.current.toggle(false);
    setFrontOn(false);
    setBackPreviewOn(false);
    setBackCaptureOn(false);
    if (killed) setPresenceOn(false);
  }, [halted, killed]);

  // True-state reporting: the shell's master switches read their
  // Observed word from these reports — the page's real sense
  // states, sent on every change. Leaving the page reports all
  // stopped: its recorder and cameras die with the page.
  const reportRef = useRef(onReport);
  reportRef.current = onReport;
  useEffect(() => {
    reportRef.current({ mic: microphone.mic, front: frontOn, back: backPreviewOn, presenceOn });
  }, [microphone.mic, frontOn, backPreviewOn, presenceOn]);
  useEffect(() => () => {
    reportRef.current({ mic: false, front: false, back: false, presenceOn: false });
  }, []);

  const togglePresence = () => {
    if (presenceOn) {
      // Off means off: every live sense stops with the activation.
      if (microphone.mic) void microphone.toggle(false);
      setFrontOn(false);
      setBackPreviewOn(false);
      setBackCaptureOn(false);
      setPresenceOn(false);
      announce("Presence off.");
      return;
    }
    setPresenceOn(true);
    announce("Presence on.");
  };

  const toggleFront = (next: boolean) => {
    if (!next) { setFrontOn(false); return; }
    void cameraGate.ensure(() => setFrontOn(true));
  };
  const toggleBackPreview = (next: boolean) => {
    if (!next) { setBackPreviewOn(false); return; }
    void cameraGate.ensure(() => setBackPreviewOn(true));
  };

  const takeFrame = async () => {
    try {
      const photo = await backCamera.current?.takePictureAsync({ quality: 0.7 });
      if (photo?.uri) {
        setFrameUri(photo.uri);
        announce("Frame captured on this device.");
      }
    } catch (error) {
      Alert.alert("Capture unavailable", error instanceof Error ? error.message : "The frame could not be captured.");
    }
  };

  return (
    <PageScroll>
      <Eyebrow>Presence</Eyebrow>
      <View style={styles.heroRow}>
        <View style={styles.lightCol}>
          <SenseLight label="Microphone" lit={microphone.mic} color="#FF6B6B" />
          <SenseLight label="Screen" lit={false} color={ink.accent} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Call Lucy"
          onPress={onCallLucy}
          style={({ pressed }) => [styles.heroBubble, pressed && styles.pressed]}
        >
          <LucyBubble pulse={pulse} {...mood} />
        </Pressable>
        <View style={styles.lightCol}>
          <SenseLight label="Front camera" lit={frontOn} color={ink.accent} />
          <SenseLight label="Back camera" lit={backPreviewOn} color={ink.accent} />
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.hero}>In the room</Text>
      <GlassButton
        label={presenceOn ? "Turn presence off" : "Activate presence"}
        bright={!presenceOn}
        selected={presenceOn}
        disabled={killed}
        onPress={togglePresence}
      />

      <GlassCard style={styles.card}>
        <Text subhead style={styles.cardTitle}>The senses, under your hand</Text>
        <SenseRow
          label="Microphone"
          detail={microphone.mic ? "Recording on this device now." : "Records on this device when on. Stops when the app backgrounds."}
          value={microphone.mic}
          disabled={halted || !presenceOn || microphone.pending}
          onChange={next => void microphone.toggle(next)}
        />
        <SenseRow
          label="Front camera"
          detail="Shows its live view here when on."
          value={frontOn}
          disabled={halted || !presenceOn || cameraGate.pending}
          onChange={toggleFront}
        />
        {frontOn && (
          <CameraView
            style={styles.inlinePreview}
            facing="front"
            onMountError={({ message }) => { setFrontOn(false); Alert.alert("Camera unavailable", message); }}
          />
        )}
        <SenseRow
          label="Back camera preview"
          detail="Seeing the frame is one switch. It captures nothing."
          value={backPreviewOn}
          disabled={halted || !presenceOn || cameraGate.pending}
          onChange={toggleBackPreview}
        />
        {backPreviewOn && (
          <CameraView
            ref={backCamera}
            style={styles.inlinePreview}
            facing="back"
            onMountError={({ message }) => { setBackPreviewOn(false); Alert.alert("Camera unavailable", message); }}
          />
        )}
        <SenseRow
          label="Back camera capture"
          detail={backCaptureOn && !backPreviewOn
            ? "Armed. Turn on the frame preview to take a frame."
            : "A separate switch from the preview: this one arms the shutter."}
          value={backCaptureOn}
          disabled={halted || !presenceOn}
          onChange={setBackCaptureOn}
        />
        {backCaptureOn && backPreviewOn && (
          <View style={styles.captureRow}>
            <GlassButton label="Take a frame" onPress={() => void takeFrame()} />
            {frameUri && <Image source={{ uri: frameUri }} style={styles.thumbnail} accessibilityLabel="Captured frame, kept on this device" />}
          </View>
        )}
        {frameUri && <Text style={styles.frameNote}>The frame stays on this device.</Text>}
        <SenseRow
          label="Silent presence"
          detail="When on, the app never speaks first. System things stay in text."
          value={silentPresence}
          onChange={setSilentPresence}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text subhead style={styles.cardTitle}>Local device inputs</Text>
        <Text style={styles.inputLine}>This device · {Platform.OS === "ios" ? "iPhone" : Platform.OS} · local only</Text>
        <Text style={styles.inputLine}>Microphone · front camera · back camera · keyboard</Text>
        <Text style={styles.inputLine}>Nothing leaves this device from this page.</Text>
      </GlassCard>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  // The hero: Lucy big and centered at the top of the page, two
  // sense lights on each side of her.
  heroRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 16, marginTop: 10, marginBottom: 6,
  },
  heroBubble: { width: "46%", maxWidth: 196, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  lightCol: { alignItems: "center", gap: 20, width: 64 },
  lightUnit: { alignItems: "center", gap: 5 },
  lightDot: { width: 15, height: 15, borderRadius: 8 },
  lightDotOff: { backgroundColor: "rgba(255,255,255,0.13)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  lightLabel: { color: ink.body, fontSize: 10.5, fontWeight: "600", textAlign: "center" },
  pressed: { opacity: 0.72 },
  hero: { color: ink.display, fontSize: 38, fontWeight: "700", letterSpacing: -0.55, marginTop: 4, marginBottom: 14, textAlign: "center" },
  card: { marginTop: 18 },
  cardTitle: { color: ink.primary, fontSize: 19, fontWeight: "700", marginBottom: 6 },
  senseRow: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: glass.edge,
  },
  senseCopy: { flex: 1, minWidth: 0 },
  senseLabel: { color: ink.primary, fontSize: 16.5, fontWeight: "600" },
  senseDetail: { color: ink.body, fontSize: 13.5, lineHeight: 18, marginTop: 2 },
  inlinePreview: { width: "100%", height: 190, borderRadius: radius.sm, overflow: "hidden", marginVertical: 8 },
  captureRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  thumbnail: { width: 52, height: 52, borderRadius: radius.chip },
  frameNote: { color: ink.muted, fontSize: 12.5, paddingBottom: 6 },
  inputLine: { color: ink.body, fontSize: 15, lineHeight: 22 },
});

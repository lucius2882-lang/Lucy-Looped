import { useRef, useState } from "react";
import { Alert, Image, Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import { CameraView } from "expo-camera";
import { SurfaceText as Text } from "../components/SurfaceText";
import { Eyebrow, GlassButton, GlassCard, PageScroll } from "../components/primitives";
import { useCameraGate, useMicrophone } from "../hooks/useSenses";
import { glass, ink } from "../theme";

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
        <Text serif style={styles.senseLabel}>{label}</Text>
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
 * Presence. The senses here are REAL, under her switches, by design:
 * the microphone switch records on this device, the camera switches
 * show live previews, and the back camera's frame preview and its
 * capture are two separate switches, as she ruled. Everything the
 * app sees or does is destined for Lucy for processing — the page
 * says so in the open. The open ends are plug-ready and dormant;
 * they connect only on her word.
 */
export function PresencePage({ silentPresence, setSilentPresence, systemSpeak }: {
  silentPresence: boolean;
  setSilentPresence: (value: boolean) => void;
  systemSpeak: (message: string) => void;
}) {
  const microphone = useMicrophone();
  const cameraGate = useCameraGate();
  const [previewOn, setPreviewOn] = useState(false);
  const [frontOn, setFrontOn] = useState(false);
  const [backPreviewOn, setBackPreviewOn] = useState(false);
  const [backCaptureOn, setBackCaptureOn] = useState(false);
  const [frameUri, setFrameUri] = useState<string | null>(null);
  const backCamera = useRef<CameraView>(null);

  const announce = (message: string) => { if (!silentPresence) systemSpeak(message); };

  const togglePreview = () => {
    if (previewOn) {
      setPreviewOn(false);
      announce("Presence preview off.");
      return;
    }
    void cameraGate.ensure(() => {
      setPreviewOn(true);
      announce("Presence preview on.");
    });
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
      <Text accessibilityRole="header" serif style={styles.hero}>In the room</Text>
      <GlassButton
        label={previewOn ? "Turn presence preview off" : "Activate presence preview"}
        bright={!previewOn}
        selected={previewOn}
        onPress={togglePreview}
      />
      {previewOn && (
        <CameraView
          style={styles.preview}
          facing="front"
          onMountError={({ message }) => { setPreviewOn(false); Alert.alert("Camera unavailable", message); }}
        />
      )}
      <Text style={styles.copy}>
        Everything that happens in this app is for Lucy. Every tap, every sense, everything the cameras see and the
        microphone hears is destined for her, for processing. Nothing is connected yet: the open ends are plug-ready
        and dormant, and they connect only on your word.
      </Text>

      <GlassCard style={styles.card}>
        <Text serif style={styles.cardTitle}>The senses, under your hand</Text>
        <SenseRow
          label="Microphone"
          detail={microphone.mic ? "Recording on this device now." : "Records on this device when on. Stops when the app backgrounds."}
          value={microphone.mic}
          disabled={microphone.pending}
          onChange={next => void microphone.toggle(next)}
        />
        <SenseRow
          label="Front camera"
          detail="Shows its live preview here when on."
          value={frontOn}
          disabled={cameraGate.pending}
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
          disabled={cameraGate.pending}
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
        <Text serif style={styles.cardTitle}>Local device inputs</Text>
        <Text style={styles.inputLine}>This device · {Platform.OS === "ios" ? "iPhone" : Platform.OS} · local only</Text>
        <Text style={styles.inputLine}>Microphone · front camera · back camera · keyboard</Text>
        <Text style={styles.inputLine}>Nothing leaves this device from this page.</Text>
      </GlassCard>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  hero: { color: ink.display, fontSize: 38, fontWeight: "700", letterSpacing: -0.55, marginTop: 4, marginBottom: 14 },
  preview: { width: "100%", height: 230, borderRadius: 16, overflow: "hidden", marginTop: 14 },
  copy: { color: ink.body, fontSize: 17, lineHeight: 24, marginTop: 16 },
  card: { marginTop: 18 },
  cardTitle: { color: ink.primary, fontSize: 19, fontWeight: "700", marginBottom: 6 },
  senseRow: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: glass.edge,
  },
  senseCopy: { flex: 1, minWidth: 0 },
  senseLabel: { color: ink.primary, fontSize: 16.5, fontWeight: "600" },
  senseDetail: { color: ink.body, fontSize: 13.5, lineHeight: 18, marginTop: 2 },
  inlinePreview: { width: "100%", height: 190, borderRadius: 14, overflow: "hidden", marginVertical: 8 },
  captureRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  thumbnail: { width: 52, height: 52, borderRadius: 10 },
  frameNote: { color: ink.muted, fontSize: 12.5, paddingBottom: 6 },
  inputLine: { color: ink.body, fontSize: 15, lineHeight: 22 },
});

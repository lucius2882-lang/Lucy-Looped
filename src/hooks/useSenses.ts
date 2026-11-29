import { useEffect, useRef, useState } from "react";
import { Alert, AppState } from "react-native";
import { useCameraPermissions } from "expo-camera";
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";

/**
 * The real senses of the shell, under the owner's hand alone
 * (Presence ruling): the switches are not theatre. The microphone
 * actually records on this device; the cameras actually show their
 * previews; backgrounding the app stops capture. Nothing leaves the
 * device — the pipe to Lucy is plug-ready and dormant, connected
 * only on her word.
 */

export function useMicrophone() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const requested = useRef(false);
  const active = useRef(false);
  const appActive = useRef(true);
  const [mic, setMic] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => {
      appActive.current = state !== "background";
      if (state === "background") {
        requested.current = false;
        if (active.current) {
          active.current = false;
          void recorder.stop().catch(() => { /* The recorder may already be stopped. */ });
          setMic(false);
        }
      }
    });
    return () => subscription.remove();
  }, [recorder]);

  const toggle = async (enabled: boolean) => {
    setPending(true);
    requested.current = enabled;
    try {
      if (!enabled) {
        await recorder.stop();
        active.current = false;
        setMic(false);
        return;
      }
      const permission = await requestRecordingPermissionsAsync();
      if (!requested.current) return;
      if (!permission.granted) {
        Alert.alert("Microphone access is off", "Allow microphone access in your device settings to record locally.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (!requested.current) return;
      await recorder.prepareToRecordAsync();
      if (!requested.current) {
        await recorder.stop();
        return;
      }
      recorder.record();
      active.current = true;
      setMic(true);
    } catch (error) {
      if (appActive.current) {
        Alert.alert("Microphone unavailable", error instanceof Error ? error.message : "The microphone could not be changed.");
      }
    } finally {
      requested.current = false;
      setPending(false);
    }
  };

  return { mic, pending, toggle };
}

/** The camera permission gate shared by Presence and the Chat call. */
export function useCameraGate() {
  const [permission, requestPermission] = useCameraPermissions();
  const [pending, setPending] = useState(false);
  const appActive = useRef(true);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => {
      appActive.current = state !== "background";
    });
    return () => subscription.remove();
  }, []);

  const ensure = async (onGranted: () => void) => {
    setPending(true);
    try {
      const current = permission?.granted ? permission : await requestPermission();
      if (!appActive.current) return;
      if (current.granted) {
        onGranted();
      } else {
        Alert.alert("Camera access is off", "Allow camera access in your device settings to show a local preview.");
      }
    } catch (error) {
      Alert.alert("Camera unavailable", error instanceof Error ? error.message : "The camera could not be started.");
    } finally {
      setPending(false);
    }
  };

  return { pending, ensure };
}

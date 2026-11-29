import { useRef, useState } from "react";
import * as Speech from "expo-speech";

/**
 * The shell's two voices, and the division between them is law:
 *
 * - LUCY speaks for memory and answers. `speak` reads her words —
 *   the messages in Chat — in her own register, and its word
 *   boundaries drive her speaking lean in the bubble.
 * - STARRY speaks only for system things: the state of the app
 *   itself, never content. `speakSystem` is pitched up and, where
 *   the device offers one, uses a different voice than Lucy's.
 *
 * One utterance at a time; a new call replaces the old. `stop`
 * silences whichever voice is speaking.
 */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [boundary, setBoundary] = useState(0);
  const run = useRef(0);
  const systemVoice = useRef<string | undefined>(undefined);
  const systemVoiceSought = useRef(false);

  const stop = () => {
    run.current += 1;
    setSpeaking(false);
    void Speech.stop().catch(() => {});
  };

  const speak = (message: string) => {
    const current = ++run.current;
    setSpeaking(true);
    setBoundary(0);
    const finish = () => { if (run.current === current) setSpeaking(false); };
    void Speech.stop().then(() => {
      if (current !== run.current) return;
      Speech.speak(message, {
        rate: 0.91,
        pitch: 1.0,
        onBoundary: () => { if (run.current === current) setBoundary(value => value + 1); },
        onDone: finish,
        onStopped: finish,
        onError: finish,
      });
    }).catch(finish);
  };

  const speakSystem = (message: string) => {
    const current = ++run.current;
    setSpeaking(true);
    const finish = () => { if (run.current === current) setSpeaking(false); };
    const utter = () => {
      if (current !== run.current) return;
      Speech.speak(message, {
        rate: 0.98,
        pitch: 1.28,
        voice: systemVoice.current,
        onDone: finish,
        onStopped: finish,
        onError: finish,
      });
    };
    void Speech.stop().then(() => {
      if (current !== run.current) return;
      if (systemVoiceSought.current) {
        utter();
        return;
      }
      systemVoiceSought.current = true;
      // Starry's voice is a different voice where the device offers
      // one: the first English voice that is not the default voice.
      void Speech.getAvailableVoicesAsync().then(voices => {
        const alternate = voices.find(voice => voice.language?.startsWith("en") && voice.quality !== "Default")
          ?? voices.find(voice => voice.language?.startsWith("en"));
        systemVoice.current = alternate?.identifier;
      }).catch(() => {}).finally(utter);
    }).catch(finish);
  };

  return { speaking, boundary, speak, speakSystem, stop };
}

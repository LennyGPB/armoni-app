import { requireOptionalNativeModule } from "expo";
import type {
  ExpoSpeechRecognitionErrorCode,
  ExpoSpeechRecognitionModule,
} from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { useSharedValue, withTiming } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";

/** Absent d'Expo Go et du web : la voix disparaît, le clavier reste. */
const speech =
  Platform.OS === "web"
    ? null
    : requireOptionalNativeModule<typeof ExpoSpeechRecognitionModule>(
        "ExpoSpeechRecognition",
      );

export const voiceAvailable = (() => {
  try {
    return speech?.isRecognitionAvailable() ?? false;
  } catch {
    return false;
  }
})();

/** Android 12 et avant : pas d'écoute continue, elle s'arrête après une phrase. */
const CONTINUOUS = Platform.OS === "ios" || Number(Platform.Version) >= 33;

/** Plus un mot pendant ce temps : le micro se ferme. */
const SILENCE = 20_000;

export type VoiceError = "denied" | "network" | "failed";

/** Silence ou arrêt voulu : rien à signaler. */
const QUIET: ExpoSpeechRecognitionErrorCode[] = [
  "aborted",
  "interrupted",
  "no-speech",
  "speech-timeout",
];

const join = (a: string, b: string) =>
  a && b ? `${a}${/\s$/.test(a) ? "" : " "}${b.trim()}` : a || b.trim();

/**
 * Dictée par la reconnaissance du téléphone : les mots s'ajoutent en direct après le texte déjà
 * écrit. `volume` (0 à 1) suit la voix, sur le thread UI.
 */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<VoiceError | null>(null);
  const volume = useSharedValue(0);
  // Texte acquis : celui d'avant la dictée, puis chaque phrase terminée.
  const kept = useRef("");
  // Faux dès que l'utilisateur reprend la main : les derniers résultats ne l'écrasent pas.
  const live = useRef(false);
  // Micro vraiment ouvert (pas pendant la demande d'autorisation).
  const open = useRef(false);
  const mounted = useRef(true);
  const silence = useRef<ReturnType<typeof setTimeout>>(undefined);
  const emit = useRef(onText);
  useEffect(() => {
    emit.current = onText;
  });

  useEffect(() => {
    if (!speech) return;
    mounted.current = true;
    const subscriptions = [
      speech.addListener("result", (event) => {
        if (!live.current) return;
        clearTimeout(silence.current);
        silence.current = setTimeout(() => speech.stop(), SILENCE);
        const text = join(kept.current, event.results[0]?.transcript ?? "");
        if (event.isFinal) kept.current = text;
        emit.current(text);
      }),
      speech.addListener("volumechange", (event) => {
        volume.set(
          withTiming(Math.min(1, Math.max(0, event.value / 8)), {
            duration: 120,
          }),
        );
      }),
      speech.addListener("error", (event) => {
        if (!live.current || QUIET.includes(event.error)) return;
        setError(
          event.error === "not-allowed"
            ? "denied"
            : event.error === "network"
              ? "network"
              : "failed",
        );
      }),
      speech.addListener("end", () => {
        clearTimeout(silence.current);
        open.current = false;
        live.current = false;
        setListening(false);
        volume.set(withTiming(0, { duration: 200 }));
      }),
    ];
    // Le micro ne reste jamais ouvert en arrière-plan. La demande d'autorisation y met aussi
    // l'app un instant : elle ne doit pas annuler l'écoute qui va suivre.
    const app = AppState.addEventListener("change", (state) => {
      if (state === "background" && open.current) speech.stop();
    });
    return () => {
      mounted.current = false;
      live.current = false;
      clearTimeout(silence.current);
      subscriptions.forEach((s) => s.remove());
      app.remove();
      speech.abort();
    };
  }, [volume]);

  async function start(text: string) {
    if (!speech || live.current) return;
    setError(null);
    live.current = true;
    kept.current = text;
    try {
      const { granted } = await speech.requestPermissionsAsync();
      // Feuille fermée ou texte touché pendant la demande.
      if (!mounted.current || !live.current) return;
      if (!granted) {
        live.current = false;
        setError("denied");
        return;
      }
      setListening(true);
      open.current = true;
      silence.current = setTimeout(() => speech.stop(), SILENCE);
      speech.start({
        lang: deviceLocale === "fr" ? "fr-FR" : "en-US",
        interimResults: true,
        maxAlternatives: 1,
        continuous: CONTINUOUS,
        addsPunctuation: Platform.OS === "ios",
        iosTaskHint: "dictation",
        androidAudioFocus: true,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 120 },
      });
    } catch {
      clearTimeout(silence.current);
      open.current = false;
      live.current = false;
      if (!mounted.current) return;
      setListening(false);
      setError("failed");
    }
  }

  /** Fin de phrase : le dernier résultat arrive encore. */
  function stop() {
    if (live.current) speech?.stop();
  }

  /** L'utilisateur reprend la main : plus rien ne s'écrit. */
  function cancel() {
    if (!live.current) return;
    live.current = false;
    setListening(false);
    speech?.abort();
  }

  return { listening, error, volume, start, stop, cancel };
}

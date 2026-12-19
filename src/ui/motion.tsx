import { useIsFocused } from "expo-router";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { View } from "react-native";
import Animated, {
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

/**
 * Vue animée « nue » : contrairement à `Animated.View` (branchée sur NativeWind), elle accepte
 * `style={[fixe, animé]}` sur Android. À utiliser pour tout ce qui bouge en continu : le style
 * animé ne contient alors que des valeurs peintes (transform, opacity, rayons, couleurs), qui
 * s'appliquent sans recalculer la page. Pas de `className` ici.
 */
export const MotionView = Animated.createAnimatedComponent(View);

type Stage = {
  clock: SharedValue<number>;
  /** S'abonner fait tourner l'horloge ; le retour désabonne. */
  subscribe: () => () => void;
};

const StageContext = createContext<Stage | null>(null);

/**
 * Horloge d'un écran (en ms) : toutes ses animations sans fin la lisent. Elle s'arrête quand
 * l'écran n'est plus devant, ou si rien ne l'utilise, et reprend là où elle en était.
 * Posée autour de chaque écran par les `_layout.tsx` (`screenLayout`).
 */
export function StageClock({ children }: { children: ReactNode }) {
  return <Clock active={useIsFocused()}>{children}</Clock>;
}

/** La même horloge, hors de la navigation (ouverture de l'app). */
export function Clock({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const clock = useSharedValue(0);
  const [users, setUsers] = useState(0);
  const pending = useSharedValue(0);
  const running = active && users > 0;

  const frames = useFrameCallback((info) => {
    // Écrans 120 Hz : 60 images par seconde suffisent à ces mouvements lents.
    const elapsed = pending.get() + (info.timeSincePreviousFrame ?? 0);
    if (elapsed < 15) {
      pending.set(elapsed);
      return;
    }
    pending.set(0);
    // Après une longue image, on ne saute pas : on reprend doucement.
    clock.set(clock.get() + Math.min(elapsed, 64));
  }, false);
  useEffect(() => {
    frames.setActive(running);
  }, [frames, running]);

  const [stage] = useState<Stage>(() => ({
    clock,
    subscribe: () => {
      setUsers((n) => n + 1);
      return () => setUsers((n) => n - 1);
    },
  }));
  return (
    <StageContext.Provider value={stage}>{children}</StageContext.Provider>
  );
}

/** L'horloge de l'écran, à lire dans un style animé avec `swing` ou `lap`. */
export function useClock(active = true) {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("useClock: StageClock manquant");
  const { clock, subscribe } = stage;
  useEffect(() => (active ? subscribe() : undefined), [active, subscribe]);
  return clock;
}

/** Aller-retour doux entre 0 et 1 ; `duration` : un aller (ms). */
export function swing(time: number, duration: number) {
  "worklet";
  return (1 - Math.cos((Math.PI * time) / duration)) / 2;
}

/** Tour régulier de 0 à 1, en boucle. */
export function lap(time: number, duration: number) {
  "worklet";
  return (time % duration) / duration;
}

/** Temps arrondi à 30 images par seconde : pour une petite forme lente, la différence est invisible. */
export function calm(time: number) {
  "worklet";
  return Math.round(time / 33) * 33;
}

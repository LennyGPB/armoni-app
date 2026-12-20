import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";

import { Droplets } from "./droplets";
import { CheckIcon } from "./icons";

/**
 * Case à cocher en goutte : contour organique, rempli depuis son centre quand `checked` ; il
 * ondule une fois quand on la touche, et éclabousse quand on la coche. Immobile sinon : une animation sans fin par ligne rend le
 * défilement saccadé. Décorative : la ligne porte le libellé et le rôle.
 */
export function DropCheck({
  checked,
  size = 44,
  color,
  phase = 0,
}: {
  checked: boolean;
  size?: number;
  /** Couleur du module ; par défaut, l'accent. */
  color?: string;
  /** Varie la forme d'une ligne à l'autre. */
  phase?: number;
}) {
  const { colors } = useTheme();
  const tone = color ?? colors.accent;
  const ring = checked ? tone : `${colors.fg}40`;
  const bg = colors.bg;
  // Une éclaboussure neuve à chaque fois qu'on coche.
  const [was, setWas] = useState(checked);
  const [bursts, setBursts] = useState(0);
  if (was !== checked) {
    setWas(checked);
    if (checked) setBursts(bursts + 1);
  }
  const on = useSharedValue(checked ? 1 : 0);
  const morph = useSharedValue(0);
  useEffect(() => {
    on.set(
      checked
        ? withSpring(1, { damping: 11, stiffness: 200 })
        : withTiming(0, { duration: 180 }),
    );
  }, [on, checked]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const wave = { duration: 380, easing: Easing.inOut(Easing.sin) };
    morph.set(withSequence(withTiming(1, wave), withTiming(0, wave)));
  }, [morph, checked]);

  const drop = useAnimatedStyle(() => {
    const r = (base: number, p: number) =>
      size * (base + 0.06 * Math.sin((morph.get() + phase + p) * Math.PI));
    return {
      width: size,
      height: size,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      // Plein : plus de bord, sinon un fin liseré sombre apparaît entre lui et le remplissage.
      borderWidth: on.get() > 0.98 ? 0 : 2,
      borderColor: ring,
      // Vide : le dégradé du fond reste visible.
      backgroundColor: on.get() > 0.98 ? tone : "transparent",
      borderTopLeftRadius: r(0.54, 0),
      borderTopRightRadius: r(0.43, 0.5),
      borderBottomRightRadius: r(0.52, 1),
      borderBottomLeftRadius: r(0.45, 1.5),
    };
  });
  const fill = useAnimatedStyle(() => ({
    position: "absolute",
    width: size * 1.5,
    height: size * 1.5,
    borderRadius: size,
    backgroundColor: tone,
    // Android garde un point visible à l'échelle 0.
    opacity: on.get() > 0.02 ? 1 : 0,
    transform: [{ scale: Math.max(0, on.get()) }],
  }));
  const check = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, on.get())),
    transform: [{ scale: 0.4 + on.get() * 0.6 }],
  }));

  return (
    <View>
      {bursts > 0 ? <Droplets key={bursts} size={size} color={tone} /> : null}
      <Animated.View style={drop}>
        <Animated.View style={fill} />
        <Animated.View style={check}>
          <CheckIcon size={size / 2} color={bg} strokeWidth={2.8} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

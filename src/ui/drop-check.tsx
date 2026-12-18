import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";

import { CheckIcon } from "./icons";

/**
 * Case à cocher en goutte : contour organique qui ondule, rempli depuis son centre quand
 * `checked`. Décorative : la ligne porte le libellé et le rôle.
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
  /** Décale l'ondulation d'une ligne à l'autre. */
  phase?: number;
}) {
  const { colors } = useTheme();
  const tone = color ?? colors.accent;
  const ring = checked ? tone : `${colors.fg}40`;
  const bg = colors.bg;
  // Vide : le dégradé du fond reste visible.
  const back = checked ? bg : "transparent";
  const on = useSharedValue(checked ? 1 : 0);
  const morph = useSharedValue(0);
  useEffect(() => {
    on.set(
      checked
        ? withSpring(1, { damping: 11, stiffness: 200 })
        : withTiming(0, { duration: 180 }),
    );
  }, [on, checked]);
  useEffect(() => {
    morph.set(
      withRepeat(
        withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [morph]);

  const drop = useAnimatedStyle(() => {
    const r = (base: number, p: number) =>
      size * (base + 0.06 * Math.sin((morph.get() + phase + p) * Math.PI));
    return {
      width: size,
      height: size,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      borderWidth: 2,
      borderColor: ring,
      backgroundColor: back,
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
    <Animated.View style={drop}>
      <Animated.View style={fill} />
      <Animated.View style={check}>
        <CheckIcon size={size / 2} color={bg} strokeWidth={2.8} />
      </Animated.View>
    </Animated.View>
  );
}

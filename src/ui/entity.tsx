import { LinearGradient } from "expo-linear-gradient";
import { useEffect, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";

import { WaveIcon } from "./icons";

const SIZES = { xs: 28, sm: 40, tab: 56, md: 80, lg: 128, xl: 192 } as const;

/**
 * L'entité Armoni : bulle organique mate (nacre → vert → vert profond) qui ondule et flotte.
 * Tout tourne sur le thread UI (Reanimated) : aucune charge sur le JS.
 * `children` : un pictogramme posé au centre, qui suit la bulle (par défaut, l'onde vocale).
 */
export function Entity({
  size = "md",
  lively = false,
  fixed = false,
  still = false,
  gradient,
  children,
  style,
}: {
  /** Taille nommée, ou en points. */
  size?: keyof typeof SIZES | number;
  lively?: boolean;
  /** Ne flotte ni ne tourne : seule la forme ondule (bouton ancré, ex. barre du bas). */
  fixed?: boolean;
  /** Immobile : petites bulles répétées dans une page qui défile. */
  still?: boolean;
  /** Matière : nacre → teinte → profondeur (par défaut, le vert de l'entité). */
  gradient?: readonly [string, string, string];
  children?: ReactNode;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const px = typeof size === "number" ? size : SIZES[size];
  const morph = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    const duration = lively ? 5200 : 8000;
    morph.set(
      withRepeat(
        withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
    float.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
      ),
    );
  }, [lively, still, morph, float]);

  const amp = lively ? 0.09 : 0.06;
  const body = useAnimatedStyle(() => {
    const m = morph.get();
    const r = (base: number, phase: number) =>
      px * (base + amp * Math.sin((m + phase) * Math.PI));
    return {
      width: px,
      height: px,
      overflow: "hidden",
      borderTopLeftRadius: r(0.52, 0),
      borderTopRightRadius: r(0.46, 0.5),
      borderBottomRightRadius: r(0.5, 1),
      borderBottomLeftRadius: r(0.48, 1.5),
      transform: [
        { rotate: `${fixed ? 0 : (m - 0.5) * (lively ? 16 : 8)}deg` },
        { scale: 1 + (m - 0.5) * 0.04 },
      ],
    };
  });
  const lift = useAnimatedStyle(() => ({
    width: px,
    height: px,
    transform: [
      {
        translateY: fixed ? 0 : (float.get() - 0.5) * (lively ? -10 : -4),
      },
    ],
  }));

  // Jamais vide : sans pictogramme, la voix d'Armoni.
  const glyph =
    children === undefined && px >= 24 ? (
      <View>
        <View style={{ position: "absolute", left: 1, top: 1 }}>
          <WaveIcon
            size={px * 0.44}
            color="rgba(0,0,0,0.25)"
            strokeWidth={2.2}
          />
        </View>
        <WaveIcon
          size={px * 0.44}
          color="rgba(255,255,255,0.92)"
          strokeWidth={2.2}
        />
      </View>
    ) : (
      children
    );

  return (
    // Android : un style animé mêlé à un style fixe dans un tableau perd le style fixe.
    // Taille et rognage vivent donc dans les styles animés ; `style` sur une vue simple.
    <View style={style} pointerEvents="none">
      <Animated.View style={lift}>
        <Animated.View style={body}>
          <LinearGradient
            colors={
              gradient ?? [
                colors.entityPearl,
                colors.entityTint,
                colors.entityDeep,
              ]
            }
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={{ flex: 1 }}
          />
          {/* Reflet doux, interne. */}
          <LinearGradient
            colors={["rgba(255,255,255,0.45)", "rgba(255,255,255,0)"]}
            start={{ x: 0.2, y: 0.1 }}
            end={{ x: 0.6, y: 0.6 }}
            style={{ position: "absolute", inset: 0 }}
          />
        </Animated.View>
        {glyph ? (
          <View
            style={{
              position: "absolute",
              inset: 0,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {glyph}
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

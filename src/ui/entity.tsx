import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import { useAnimatedStyle } from "react-native-reanimated";

import { useTheme } from "@/theme/theme";

import { Logo } from "./logo";
import { calm, MotionView, swing, useClock } from "./motion";

const SIZES = { xs: 28, sm: 40, tab: 56, md: 80, lg: 128, xl: 192 } as const;

/**
 * L'entité Armoni : bulle organique mate (nacre → vert → vert profond) qui ondule et flotte.
 * Tout tourne sur le thread UI (Reanimated) : aucune charge sur le JS.
 * `children` : un pictogramme posé au centre, qui suit la bulle (sans lui, c'est le logo, `logo.tsx`).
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

  // Sans pictogramme, l'entité est Armoni elle-même : son logo vivant.
  if (children === undefined && !gradient)
    return (
      <View style={style} pointerEvents="none">
        {still ? (
          <Logo size={px} still />
        ) : (
          <Floating px={px} lively={lively} fixed={fixed}>
            <Logo size={px} lively={lively} />
          </Floating>
        )}
      </View>
    );

  const inside = (
    <>
      <LinearGradient
        colors={
          gradient ?? [colors.entityPearl, colors.entityTint, colors.entityDeep]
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
    </>
  );
  const mark = children ? <View style={CENTER}>{children}</View> : null;

  return (
    <View style={style} pointerEvents="none">
      {still ? (
        // Immobile : de simples vues, rien à animer ni à suivre.
        <View style={{ width: px, height: px }}>
          <View style={[{ width: px, height: px }, restShape(px, fixed)]}>
            {inside}
          </View>
          {mark}
        </View>
      ) : (
        <Living px={px} lively={lively} fixed={fixed} mark={mark}>
          {inside}
        </Living>
      )}
    </View>
  );
}

const CENTER = {
  position: "absolute",
  inset: 0,
  alignItems: "center",
  justifyContent: "center",
} as const;

/** Forme au repos (celle du début de l'ondulation). */
const restShape = (px: number, fixed: boolean): ViewStyle => ({
  overflow: "hidden",
  borderTopLeftRadius: px * 0.52,
  borderTopRightRadius: px * 0.52,
  borderBottomRightRadius: px * 0.5,
  borderBottomLeftRadius: px * 0.42,
  transform: [{ rotate: fixed ? "0deg" : "-4deg" }, { scale: 0.98 }],
});

/** La bulle qui ondule et flotte. Styles animés : seulement des valeurs peintes (`motion.tsx`). */
function Living({
  px,
  lively,
  fixed,
  mark,
  children,
}: {
  px: number;
  lively: boolean;
  fixed: boolean;
  mark: ReactNode;
  children: ReactNode;
}) {
  const clock = useClock();
  const amp = lively ? 0.09 : 0.06;
  const body = useAnimatedStyle(() => {
    const time = px < 90 ? calm(clock.get()) : clock.get();
    const m = swing(time, lively ? 5200 : 8000);
    const r = (base: number, phase: number) =>
      px * (base + amp * Math.sin((m + phase) * Math.PI));
    return {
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
  return (
    <Floating px={px} lively={lively} fixed={fixed}>
      <MotionView style={[{ width: px, height: px, overflow: "hidden" }, body]}>
        {children}
      </MotionView>
      {mark}
    </Floating>
  );
}

/** Le flottement, commun à la bulle et au logo. */
function Floating({
  px,
  lively,
  fixed,
  children,
}: {
  px: number;
  lively: boolean;
  fixed: boolean;
  children: ReactNode;
}) {
  const clock = useClock();
  const lift = useAnimatedStyle(() => {
    const time = px < 90 ? calm(clock.get()) : clock.get();
    return {
      transform: [
        {
          translateY: fixed
            ? 0
            : (swing(time, 3000) - 0.5) * (lively ? -10 : -4),
        },
      ],
    };
  });
  return (
    <MotionView style={[{ width: px, height: px }, lift]}>
      {children}
    </MotionView>
  );
}

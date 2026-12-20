import { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { CheckIcon, LockIcon, MailIcon, WaveIcon } from "@/ui/icons";
import { MotionView, swing, useClock } from "@/ui/motion";

const BODY = 116;
const SCENE = { w: 220, h: 164 };
/** Les gouttes autour d'Armoni : elles rentrent une à une quand un champ est bon. */
const DROPS = [
  { x: -84, y: -38, size: 20, beat: 2300 },
  { x: 86, y: 30, size: 16, beat: 2900 },
];

const ICONS = {
  idle: WaveIcon,
  email: MailIcon,
  password: LockIcon,
  ready: CheckIcon,
};

/**
 * Armoni pendant la connexion : elle montre ce qu'on est en train de remplir, avale une goutte
 * par champ correct, et secoue la tête quand ça ne va pas. `compact` : clavier ouvert.
 */
export function AuthHost({
  state,
  filled,
  error,
  compact,
}: {
  state: keyof typeof ICONS;
  /** Nombre de champs corrects. */
  filled: number;
  error: string | null;
  compact: boolean;
}) {
  const { colors } = useTheme();
  const Icon = ICONS[state];
  const gulp = useSharedValue(0);
  const shake = useSharedValue(0);
  const size = useSharedValue(compact ? 0.62 : 1);

  const before = useRef(filled);
  useEffect(() => {
    if (filled > before.current)
      gulp.set(
        withSequence(
          withTiming(0, { duration: 260 }),
          withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 6, stiffness: 160 }),
        ),
      );
    before.current = filled;
  }, [filled, gulp]);

  useEffect(() => {
    if (!error) return;
    shake.set(
      withSequence(
        withTiming(-1, { duration: 60 }),
        withTiming(1, { duration: 90 }),
        withTiming(-0.6, { duration: 80 }),
        withSpring(0, { damping: 7, stiffness: 320 }),
      ),
    );
  }, [error, shake]);

  useEffect(() => {
    size.set(withTiming(compact ? 0.62 : 1, { duration: 240 }));
  }, [compact, size]);

  const body = useAnimatedStyle(() => ({
    transform: [
      { translateX: shake.get() * 12 },
      { rotate: `${shake.get() * 5}deg` },
      { scaleX: size.get() * (1 + gulp.get() * 0.1) },
      { scaleY: size.get() * (1 + gulp.get() * 0.05) },
    ],
  }));

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      className="items-center justify-center self-center"
      style={{ width: SCENE.w, height: compact ? 84 : SCENE.h }}
    >
      {compact
        ? null
        : DROPS.map((drop, i) => (
            <Drop
              key={drop.beat}
              {...drop}
              color={mix(colors.bg, colors.accent, 0.45)}
              inside={filled > i}
            />
          ))}
      <MotionView style={body}>
        {state === "idle" ? (
          <Entity size={BODY} lively />
        ) : (
          <Entity size={BODY} lively>
            <View style={{ width: 48, height: 48 }}>
              <Animated.View
                key={state}
                entering={ZoomIn.duration(260)}
                exiting={FadeOut.duration(120)}
                style={{ position: "absolute" }}
              >
                <Icon
                  size={48}
                  color="rgba(255,255,255,0.95)"
                  shadow="rgba(0,0,0,0.25)"
                  strokeWidth={2}
                />
              </Animated.View>
            </View>
          </Entity>
        )}
      </MotionView>
    </View>
  );
}

function Drop({
  x,
  y,
  size,
  beat,
  color,
  inside,
}: {
  x: number;
  y: number;
  size: number;
  beat: number;
  color: string;
  inside: boolean;
}) {
  const clock = useClock(!inside);
  const out = useSharedValue(inside ? 0 : 1);
  useEffect(() => {
    out.set(
      inside
        ? withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) })
        : withSpring(1, { damping: 11, stiffness: 120 }),
    );
  }, [inside, out]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x * out.get() },
      { translateY: y * out.get() + swing(clock.get(), beat) * 8 },
      { scale: 0.4 + out.get() * 0.6 },
    ],
  }));
  return (
    <MotionView
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

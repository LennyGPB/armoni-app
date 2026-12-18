import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";
import { ArrowRightIcon } from "./icons";

const HEIGHT = 68;
const DROP = 48;
/** Niveau du liquide (haut de la vague) : au repos, puis bouton enfoncé. */
const REST = HEIGHT * 0.52;
const PRESSED = HEIGHT * 0.08;

/**
 * Bouton principal d'un écran : une pilule de liquide. Une vague circule à l'intérieur ; au
 * toucher, la pilule s'écrase un peu et le liquide monte. La flèche est dans une goutte qui ondule.
 * Un seul par écran (les autres actions : `Button`). `quiet` : version neutre (ex. « Passer »).
 */
export function LiquidButton({
  label,
  onPress,
  quiet = false,
  loading = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  quiet?: boolean;
  loading?: boolean;
  disabled?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const [width, setWidth] = useState(0);
  const inactive = disabled || loading;
  const dark = scheme === "dark";

  const press = useSharedValue(0);
  const squash = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 - press.get() * 0.02 },
      { scaleY: 1 - press.get() * 0.07 },
    ],
  }));

  // Calculées ici : le thread UI ne peut pas appeler `mix`.
  const body = quiet
    ? ([colors.surface, colors.surface] as const)
    : ([
        mix(colors.accent, "#ffffff", dark ? 0.45 : 0.16),
        colors.accent,
      ] as const);
  const wave = quiet
    ? colors.accent
    : mix(
        colors.accent,
        dark ? colors.entityDeep : "#000000",
        dark ? 0.55 : 0.3,
      );

  return (
    <Animated.View style={squash}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPressIn={() =>
          press.set(withSpring(1, { damping: 16, stiffness: 260 }))
        }
        onPressOut={() =>
          press.set(withSpring(0, { damping: 9, stiffness: 170 }))
        }
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onPress();
        }}
        style={{
          height: HEIGHT,
          borderRadius: HEIGHT / 2,
          overflow: "hidden",
          justifyContent: "center",
          opacity: disabled && !loading ? 0.45 : 1,
          borderWidth: quiet ? 1 : 0,
          borderColor: `${colors.fg}1f`,
        }}
      >
        <LinearGradient
          colors={body}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={{ position: "absolute", inset: 0 }}
        />
        {width > 0 ? (
          <>
            <Wave
              width={width}
              color={wave}
              opacity={quiet ? 0.08 : 0.28}
              duration={7000}
              offset={-6}
              reverse
              press={press}
            />
            <Wave
              width={width}
              color={wave}
              opacity={quiet ? 0.1 : 0.4}
              duration={4600}
              offset={4}
              press={press}
            />
          </>
        ) : null}

        {loading ? (
          <ActivityIndicator color={quiet ? colors.fg : colors.onAccent} />
        ) : (
          // Marge de la goutte des deux côtés : le libellé reste au centre de la pilule.
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="text-center font-display text-xl tracking-tight"
            style={{
              color: quiet ? colors.fg : colors.onAccent,
              marginHorizontal: DROP + 18,
            }}
          >
            {label}
          </Text>
        )}
        {loading ? null : (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              right: (HEIGHT - DROP) / 2,
              top: (HEIGHT - DROP) / 2 - (quiet ? 1 : 0),
            }}
          >
            <ArrowDrop
              fill={quiet ? `${colors.accent}26` : colors.onAccent}
              color={colors.accent}
              moving={!disabled}
            />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** Nappe de liquide : elle défile sans fin, et monte quand `press` passe à 1. */
function Wave({
  width,
  color,
  opacity,
  duration,
  offset,
  reverse = false,
  press,
}: {
  width: number;
  color: string;
  opacity: number;
  duration: number;
  offset: number;
  reverse?: boolean;
  press: { get: () => number };
}) {
  const shift = useSharedValue(0);
  useEffect(() => {
    shift.set(
      withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false),
    );
  }, [shift, duration]);
  const style = useAnimatedStyle(() => ({
    position: "absolute",
    left: 0,
    top: 0,
    width: width * 2,
    // Marge : le ressort peut remonter la nappe au-delà du niveau enfoncé.
    height: HEIGHT + 30,
    opacity,
    transform: [
      {
        translateX: reverse ? -width * (1 - shift.get()) : -width * shift.get(),
      },
      { translateY: REST + offset + (PRESSED - REST) * press.get() },
    ],
  }));
  return (
    <Animated.View pointerEvents="none" style={style}>
      <Svg
        width={width * 2}
        height={HEIGHT + 30}
        viewBox="0 0 200 98"
        preserveAspectRatio="none"
      >
        <Path d="M0 7Q25 -5 50 7T100 7T150 7T200 7V98H0Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

/** Goutte à droite : sa forme ondule, la flèche avance doucement. */
function ArrowDrop({
  fill,
  color,
  moving,
}: {
  fill: string;
  color: string;
  moving: boolean;
}) {
  const morph = useSharedValue(0);
  const nudge = useSharedValue(0);
  useEffect(() => {
    morph.set(
      withRepeat(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
    nudge.set(
      moving
        ? withRepeat(
            withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
            -1,
            true,
          )
        : withTiming(0),
    );
  }, [morph, nudge, moving]);
  const shape = useAnimatedStyle(() => {
    const r = (base: number, phase: number) =>
      DROP * (base + 0.07 * Math.sin((morph.get() + phase) * Math.PI));
    return {
      width: DROP,
      height: DROP,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: fill,
      borderTopLeftRadius: r(0.54, 0),
      borderTopRightRadius: r(0.42, 0.5),
      borderBottomRightRadius: r(0.52, 1),
      borderBottomLeftRadius: r(0.44, 1.5),
    };
  });
  const arrow = useAnimatedStyle(() => ({
    transform: [{ translateX: -1.5 + nudge.get() * 3 }],
  }));
  return (
    <Animated.View style={shape}>
      <Animated.View style={arrow}>
        <ArrowRightIcon size={22} color={color} strokeWidth={2.4} />
      </Animated.View>
    </Animated.View>
  );
}

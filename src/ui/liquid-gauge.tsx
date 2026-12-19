import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useChoiceT } from "@/i18n/choice-messages";
import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";
import { calm, MotionView, swing, useClock } from "./motion";

const TRACK = 56;
const DROP = 64;

/**
 * Question de quantité : un tube qu'on remplit en glissant une goutte, un cran par réponse (de
 * la plus petite à la plus grande). Au repos à gauche : pas de réponse. Un appui sur le tube
 * y envoie la goutte. La réponse s'affiche en grand au-dessus.
 */
export function LiquidGauge({
  label,
  hint,
  options,
  value,
  onChange,
  color,
}: {
  label: string;
  hint?: string;
  options: readonly { value: string; label: string }[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  /** Couleur du liquide (module) ; par défaut, l'accent. */
  color?: string;
}) {
  const t = useChoiceT();
  const { colors, scheme } = useTheme();
  const tone = color ?? colors.accent;
  const [width, setWidth] = useState(0);
  const stops = options.length;
  const usable = Math.max(1, width - DROP);
  const level = options.findIndex((o) => o.value === value) + 1;

  const x = useSharedValue(0);
  const dragging = useSharedValue(false);
  const current = useSharedValue(level);
  // Traîne derrière la goutte : l'écart entre les deux l'étire, comme un liquide.
  const trail = useDerivedValue(() =>
    withSpring(x.get(), { damping: 18, stiffness: 160 }),
  );

  useEffect(() => {
    if (width === 0 || dragging.get()) return;
    current.set(level);
    x.set(
      withSpring((level / stops) * usable, { damping: 16, stiffness: 190 }),
    );
  }, [level, stops, usable, width, x, dragging, current]);

  // Pas encore de réponse : la goutte avance un peu, pour montrer le geste.
  const nudge = useSharedValue(0);
  const waiting = level === 0;
  useEffect(() => {
    nudge.set(
      waiting
        ? withRepeat(
            withDelay(
              1400,
              withSequence(
                withTiming(16, {
                  duration: 420,
                  easing: Easing.out(Easing.quad),
                }),
                withSpring(0, { damping: 8, stiffness: 160 }),
              ),
            ),
            -1,
          )
        : withTiming(0, { duration: 120 }),
    );
  }, [nudge, waiting]);

  const pick = (next: number) => {
    void Haptics.selectionAsync();
    onChange(next === 0 ? undefined : options[next - 1].value);
  };

  const pan = usePanGesture({
    // Un glissement vertical reste un défilement de la page.
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onActivate: () => {
      "worklet";
      dragging.set(true);
    },
    onUpdate: (e) => {
      "worklet";
      const to = Math.min(usable, Math.max(0, e.x - DROP / 2));
      x.set(withSpring(to, { damping: 34, stiffness: 520 }));
      const near = Math.round((to / usable) * stops);
      if (near !== current.get()) {
        current.set(near);
        scheduleOnRN(pick, near);
      }
    },
    onFinalize: () => {
      "worklet";
      if (!dragging.get()) return;
      dragging.set(false);
      x.set(
        withSpring((current.get() / stops) * usable, {
          damping: 12,
          stiffness: 200,
        }),
      );
    },
  });
  const tap = useTapGesture({
    onActivate: (e) => {
      "worklet";
      const to = Math.min(usable, Math.max(0, e.x - DROP / 2));
      const near = Math.round((to / usable) * stops);
      if (near !== current.get()) scheduleOnRN(pick, near);
    },
  });
  const gesture = useExclusiveGestures(pan, tap);

  const fill = useAnimatedStyle(() => ({
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    // Vide tant que la goutte n'a pas bougé ; sinon le liquide va jusqu'à elle.
    width: x.get() + nudge.get() + DROP / 2,
    opacity: Math.max(0, Math.min(1, (x.get() + nudge.get()) / 24)),
  }));
  const clock = useClock();
  const drop = useAnimatedStyle(() => {
    const stretch = Math.min(0.28, Math.abs(x.get() - trail.get()) / 180);
    const m = swing(calm(clock.get()), 2400);
    const r = (base: number, phase: number) =>
      DROP * (base + 0.06 * Math.sin((m + phase) * Math.PI));
    return {
      borderTopLeftRadius: r(0.53, 0),
      borderTopRightRadius: r(0.44, 0.5),
      borderBottomRightRadius: r(0.52, 1),
      borderBottomLeftRadius: r(0.45, 1.5),
      transform: [
        { translateX: x.get() + nudge.get() },
        { scaleX: 1 + stretch },
        { scaleY: 1 - stretch * 0.55 },
      ],
    };
  });

  const chosen = level > 0 ? options[level - 1].label : null;
  const matter = [
    mix(tone, "#ffffff", scheme === "dark" ? 0.6 : 0.5),
    tone,
    mix(tone, "#000000", 0.3),
  ] as const;

  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text className="font-display text-lg tracking-tight text-fg">
          {label}
        </Text>
        {hint ? <Text className="text-sm text-muted">{hint}</Text> : null}
      </View>
      <View style={{ height: 44, justifyContent: "center" }}>
        <Animated.View
          key={chosen ?? "none"}
          entering={FadeInDown.duration(200)}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className={chosen ? "font-display" : "font-display-regular"}
            style={{
              fontSize: chosen ? 32 : 24,
              lineHeight: 42,
              letterSpacing: -0.6,
              color: chosen ? tone : colors.muted,
            }}
          >
            {chosen ?? t.slide}
          </Text>
        </Animated.View>
      </View>
      {/* Racine des gestes ici aussi : la jauge sert dans des feuilles (Modal). */}
      <GestureHandlerRootView style={{ height: DROP }}>
        <GestureDetector gesture={gesture}>
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={label}
            accessibilityValue={{ text: chosen ?? t.slide }}
            accessibilityActions={[
              { name: "increment" },
              { name: "decrement" },
            ]}
            onAccessibilityAction={(e) => {
              const next =
                level + (e.nativeEvent.actionName === "increment" ? 1 : -1);
              if (next >= 0 && next <= stops) pick(next);
            }}
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            style={{ height: DROP, justifyContent: "center" }}
          >
            <View
              style={{
                height: TRACK,
                borderRadius: TRACK / 2,
                borderWidth: 1,
                borderColor: `${colors.fg}1a`,
                backgroundColor: colors.surface,
                overflow: "hidden",
              }}
            >
              {width > 0 ? (
                <Animated.View style={fill}>
                  <LinearGradient
                    colors={[`${tone}59`, `${tone}d9`]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ flex: 1 }}
                  />
                </Animated.View>
              ) : null}
              {/* Un cran par réponse. */}
              {width > 0 && stops <= 8
                ? options.map((option, i) => (
                    <View
                      key={option.value}
                      style={{
                        position: "absolute",
                        left: ((i + 1) / stops) * usable + DROP / 2 - 4,
                        top: TRACK / 2 - 4,
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: colors.fg,
                        opacity: 0.22,
                      }}
                    />
                  ))
                : null}
            </View>
            <MotionView
              style={[
                {
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: DROP,
                  height: DROP,
                  overflow: "hidden",
                },
                drop,
              ]}
            >
              <LinearGradient
                colors={matter}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                }}
              >
                {[13, 20, 13].map((height, i) => (
                  <View
                    key={i}
                    style={{
                      width: 3,
                      height,
                      borderRadius: 2,
                      backgroundColor: "rgba(255,255,255,0.92)",
                    }}
                  />
                ))}
              </LinearGradient>
            </MotionView>
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
    </View>
  );
}

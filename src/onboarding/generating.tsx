import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { SparkIcon, type IconComponent } from "@/ui/icons";
import { Thread } from "@/ui/threads";

import { AbsorbPill, PILL } from "./absorb-pill";
import { useOnboardingT } from "./model";

/** Une réponse de l'utilisateur, telle qu'elle flotte autour de l'entité. */
export type Morsel = { label: string; icon: IconComponent; tone: string };

const LINES = ["line1", "line2", "line3", "line4"] as const;
const ENTITY = 184;
const HEIGHT = 416;
/** Une réponse avalée à chaque battement. */
const BEAT = 1600;
/** Temps laissé au final (tout est avalé) avant d'afficher le portrait. */
export const FINALE_MS = 1150;

/** Places autour de l'entité, en diagonale l'une après l'autre (écarts au centre). */
const SLOTS = [
  { x: -78, y: -178 },
  { x: 76, y: 178 },
  { x: 80, y: -122 },
  { x: -80, y: 122 },
] as const;
const MAX_PILL = 208;

/**
 * Génération du portrait : les réponses de l'utilisateur flottent autour de l'entité, reliées
 * à elle, et elle les avale une à une en grossissant. `done` : elle avale tout le reste.
 */
export function Generating({
  morsels,
  active,
  done,
  failed,
  onRetry,
}: {
  morsels: readonly Morsel[];
  active: boolean;
  done: boolean;
  failed: boolean;
  onRetry: () => void;
}) {
  const t = useOnboardingT().onboarding;
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  // Nombre de réponses déjà avalées : la dernière reste affichée au centre.
  const [eaten, setEaten] = useState(0);
  const around = Math.min(SLOTS.length, Math.max(1, morsels.length - 1));

  useEffect(() => {
    if (!active || done) return;
    const timer = setInterval(() => setEaten((n) => n + 1), BEAT);
    return () => clearInterval(timer);
  }, [active, done]);

  const gulp = useSharedValue(0);
  const growth = useSharedValue(0);
  const finale = useSharedValue(0);
  useEffect(() => {
    // Elle grossit tout du long, de plus en plus doucement (durée inconnue).
    if (active)
      growth.set(
        withTiming(1, { duration: 18_000, easing: Easing.out(Easing.quad) }),
      );
  }, [active, growth]);
  useEffect(() => {
    if (eaten === 0) return;
    gulp.set(
      withDelay(
        520,
        withSequence(
          withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 7, stiffness: 150 }),
        ),
      ),
    );
  }, [eaten, gulp]);
  useEffect(() => {
    if (!done) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    gulp.set(withDelay(480, withSpring(3.2, { damping: 6, stiffness: 120 })));
    finale.set(withDelay(430, withSpring(1, { damping: 10, stiffness: 150 })));
  }, [done, gulp, finale]);
  const spark = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, finale.get())),
    transform: [{ scale: 0.3 + finale.get() * 0.7 }],
  }));
  const threads = useAnimatedStyle(() => ({
    position: "absolute",
    left: 0,
    top: 0,
    opacity: 1 - Math.min(1, Math.max(0, finale.get() * 1.4)),
  }));
  const body = useAnimatedStyle(() => {
    const base = 0.84 + growth.get() * 0.2;
    return {
      transform: [
        { scaleX: base + gulp.get() * 0.08 },
        { scaleY: base + gulp.get() * 0.06 },
      ],
    };
  });

  const first = Math.max(0, eaten - 1);
  const visible = Array.from(
    { length: eaten - first + around },
    (_, i) => first + i,
  );

  return (
    <View className="items-center gap-7 self-stretch">
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: HEIGHT, alignSelf: "stretch" }}
      >
        {width > 0 ? (
          <Animated.View style={threads}>
            <Svg width={width} height={HEIGHT}>
              {SLOTS.map((slot, i) => (
                <Thread
                  key={i}
                  from={{ x: width / 2, y: HEIGHT / 2 }}
                  to={{ x: width / 2 + slot.x, y: HEIGHT / 2 + slot.y }}
                  width={6}
                  color={colors.accent}
                  opacity={0.28}
                />
              ))}
            </Svg>
          </Animated.View>
        ) : null}
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: (HEIGHT - ENTITY) / 2,
            alignItems: "center",
          }}
        >
          <Animated.View entering={ZoomIn.springify().damping(14)}>
            <Animated.View style={body}>
              <Entity size={ENTITY} lively>
                {/* Final : l'étincelle du portrait, qui prend la suite sur l'écran suivant. */}
                <Animated.View style={spark}>
                  <View style={{ position: "absolute", left: 2, top: 3 }}>
                    <SparkIcon
                      size={68}
                      color="rgba(0,0,0,0.25)"
                      strokeWidth={1.8}
                    />
                  </View>
                  <SparkIcon
                    size={68}
                    color="rgba(255,255,255,0.96)"
                    strokeWidth={1.8}
                  />
                </Animated.View>
              </Entity>
            </Animated.View>
          </Animated.View>
        </View>
        {width > 0
          ? visible.map((i) => {
              const slot = SLOTS[i % SLOTS.length];
              const morsel = morsels[i % morsels.length];
              return (
                <View
                  key={i}
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    left: width / 2 + slot.x - MAX_PILL / 2,
                    top: HEIGHT / 2 + slot.y - PILL / 2,
                    width: MAX_PILL,
                    height: PILL,
                    alignItems: "center",
                  }}
                >
                  <Float phase={i * 0.29}>
                    <AbsorbPill
                      text={morsel.label}
                      icon={morsel.icon}
                      tone={morsel.tone}
                      absorbed={i < eaten || done}
                      travel={{ x: -slot.x, y: -slot.y }}
                      maxWidth={MAX_PILL}
                      fontSize={15}
                      // Les premières arrivent en cascade, les suivantes quand la place se libère.
                      enterDelay={eaten === 0 ? 250 + i * 160 : 560}
                      // L'icône cède la place quand la suivante arrive au centre.
                      exitDelay={420}
                      keepIcon={!done}
                    />
                  </Float>
                </View>
              );
            })
          : null}
      </View>

      <View className="items-center gap-2.5 px-2">
        <Text
          accessibilityRole="header"
          className="text-center font-display text-[32px] leading-[41px] tracking-tight text-fg"
          // Étroit : deux lignes équilibrées, pas un mot seul en bas.
          style={{ maxWidth: 300 }}
        >
          {t.generating.title}
        </Text>
        <View style={{ minHeight: 56, justifyContent: "center" }}>
          {failed ? (
            <Button label={t.retry} variant="secondary" onPress={onRetry} />
          ) : (
            <Status active={active} />
          )}
        </View>
      </View>
    </View>
  );
}

/** Ce qu'Armoni est en train de faire : une phrase toutes les 2,6 s, la dernière reste. */
function Status({ active }: { active: boolean }) {
  const t = useOnboardingT().onboarding.generating;
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () => setLine((l) => Math.min(l + 1, LINES.length - 1)),
      2600,
    );
    return () => clearInterval(timer);
  }, [active]);
  return (
    <Animated.View key={line} entering={FadeInDown.duration(320)}>
      <Text
        accessibilityLiveRegion="polite"
        className="text-center font-display-regular text-lg text-accent"
      >
        {t[LINES[line]]}
      </Text>
    </Animated.View>
  );
}

/** Flottement lent, décalé d'une réponse à l'autre. */
function Float({
  phase,
  children,
}: {
  phase: number;
  children: React.ReactNode;
}) {
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(
      withRepeat(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [drift]);
  const style = useAnimatedStyle(() => {
    const a = (drift.get() + phase) * Math.PI;
    return {
      transform: [
        { translateX: Math.cos(a) * 3 },
        { translateY: Math.sin(a) * 5 },
      ],
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  FadeOutUp,
  interpolateColor,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";

import { useWelcomeT } from "@/i18n/welcome-messages";
import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { ListIcon } from "@/ui/icons";

import { MODULES } from "./model";

const ENTITY = 192;
/** Bulle de phrase : sa hauteur, son écart avec l'entité, et la goutte qu'elle devient. */
const PILL = 52;
const GAP = 30;
const DROP = 24;

const EXAMPLES = [
  { key: "expense", icon: MODULES.BUDGET.icon, tone: MODULES.BUDGET.tone },
  { key: "reading", icon: MODULES.READING.icon, tone: MODULES.READING.tone },
  { key: "task", icon: ListIcon, tone: "accent" },
  { key: "sport", icon: MODULES.SPORT.icon, tone: MODULES.SPORT.tone },
] as const;

/** Une phrase : elle se lit, se fait absorber, puis l'entité montre où elle l'a rangée. */
const PHASES = { say: 2300, absorb: 760, filed: 1700 } as const;
type Phase = keyof typeof PHASES;
const NEXT: Record<Phase, Phase> = {
  say: "absorb",
  absorb: "filed",
  filed: "say",
};

const WORD = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 22 }, { scale: 0.94 }] },
  100: {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
    easing: Easing.out(Easing.cubic),
  },
}).duration(650);

/** Accueil de l'onboarding : la promesse en deux temps, et l'entité qui la démontre. */
export function Welcome() {
  const t = useWelcomeT();
  return (
    <View className="items-center gap-11 self-stretch">
      <Demo />
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${t.title} ${t.subtitle}`}
        className="items-center gap-1.5"
      >
        <Words
          text={t.title}
          delay={250}
          gap={11}
          className="font-display text-[48px] leading-[61px] tracking-tight text-fg"
        />
        <Words
          text={t.subtitle}
          delay={900}
          gap={6}
          className="font-display-regular text-[27px] leading-[35px] tracking-tight text-accent"
        />
      </View>
    </View>
  );
}

function Words({
  text,
  delay,
  gap,
  className,
}: {
  text: string;
  delay: number;
  /** Espace entre les mots (points). */
  gap: number;
  className: string;
}) {
  return (
    <View
      className="flex-row flex-wrap justify-center"
      style={{ columnGap: gap }}
    >
      {text.split(" ").map((word, i) => (
        <Animated.Text
          key={i}
          entering={WORD.delay(delay + i * 130)}
          className={className}
        >
          {word}
        </Animated.Text>
      ))}
    </View>
  );
}

function Demo() {
  const t = useWelcomeT();
  const { colors } = useTheme();
  const [{ index, phase }, setStep] = useState<{
    index: number;
    phase: Phase;
  }>({ index: 0, phase: "say" });

  useEffect(() => {
    const timer = setTimeout(
      () =>
        setStep((s) => ({
          index:
            s.phase === "filed" ? (s.index + 1) % EXAMPLES.length : s.index,
          phase: NEXT[s.phase],
        })),
      PHASES[phase],
    );
    return () => clearTimeout(timer);
  }, [index, phase]);

  // L'entité avale la goutte : elle s'étire vers elle, puis gonfle et se repose.
  const gulp = useSharedValue(0);
  useEffect(() => {
    if (phase !== "absorb") return;
    gulp.set(
      withDelay(
        560,
        withSequence(
          withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 7, stiffness: 150 }),
        ),
      ),
    );
  }, [phase, gulp]);
  const body = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 + gulp.get() * 0.09 },
      { scaleY: 1 + gulp.get() * 0.05 },
    ],
  }));

  const example = EXAMPLES[index];
  const text = t[example.key];
  const tone = colors[example.tone];
  const Icon = example.icon;

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ height: ENTITY + GAP + PILL, alignSelf: "stretch" }}
    >
      {/* Sous l'entité dans l'ordre de dessin : la goutte passe derrière elle en entrant. */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: ENTITY + GAP,
          height: PILL,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {phase === "filed" ? (
          <Animated.View
            key={`filed-${index}`}
            entering={FadeInDown.duration(350)}
            exiting={FadeOut.duration(200)}
            className="flex-row items-center gap-2.5"
          >
            <View
              style={{
                width: 9,
                height: 9,
                backgroundColor: tone,
                borderTopLeftRadius: 5,
                borderBottomLeftRadius: 5,
                borderBottomRightRadius: 5,
                transform: [{ rotate: "45deg" }],
              }}
            />
            <Text className="font-display text-xl" style={{ color: tone }}>
              {text.filed}
            </Text>
          </Animated.View>
        ) : (
          <Phrase
            key={`say-${index}`}
            text={text.say}
            absorbed={phase === "absorb"}
          />
        )}
      </View>

      <View style={{ alignItems: "center" }}>
        <Animated.View style={body}>
          <Entity size={ENTITY} lively>
            {phase === "filed" ? (
              <Animated.View
                key={index}
                entering={ZoomIn.springify().damping(11)}
                exiting={FadeOutUp.duration(300)}
              >
                {/* Relief : ombre décalée sous le trait nacré. */}
                <View style={{ position: "absolute", left: 2, top: 3 }}>
                  <Icon size={64} color="rgba(0,0,0,0.25)" strokeWidth={1.8} />
                </View>
                <Icon
                  size={64}
                  color="rgba(255,255,255,0.95)"
                  strokeWidth={1.8}
                />
              </Animated.View>
            ) : null}
          </Entity>
        </Animated.View>
      </View>
    </View>
  );
}

/** La phrase dans sa bulle ; absorbée, elle se resserre en goutte et monte dans l'entité. */
function Phrase({ text, absorbed }: { text: string; absorbed: boolean }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const squeeze = useSharedValue(0);
  const rise = useSharedValue(0);
  useEffect(() => {
    if (!absorbed) return;
    squeeze.set(
      withTiming(1, { duration: 340, easing: Easing.inOut(Easing.cubic) }),
    );
    rise.set(
      withDelay(
        260,
        withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) }),
      ),
    );
  }, [absorbed, squeeze, rise]);

  // Calculée ici : le thread UI ne peut pas appeler `mix`.
  const from = mix(colors.bg, colors.fg, 0.14);
  const to = colors.entityTint;
  const bubble = useAnimatedStyle(() => {
    const s = squeeze.get();
    const w = width + (DROP - width) * s;
    const h = PILL + (DROP - PILL) * s;
    return {
      position: "absolute",
      left: (width - w) / 2,
      top: (PILL - h) / 2,
      width: w,
      height: h,
      borderRadius: h / 2,
      backgroundColor: interpolateColor(s, [0, 1], [from, to]),
      // Une goutte qui monte s'allonge.
      transform: [
        { translateY: -(GAP + PILL) * rise.get() },
        { scaleY: 1 + Math.sin(rise.get() * Math.PI) * 0.5 },
      ],
    };
  });
  const label = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - squeeze.get() * 2.2),
  }));

  return (
    <Animated.View
      entering={FadeInDown.duration(450).delay(120)}
      exiting={FadeOut.duration(60)}
    >
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{
          height: PILL,
          justifyContent: "center",
          paddingHorizontal: 22,
        }}
      >
        {width > 0 ? <Animated.View style={bubble} /> : null}
        <Animated.View style={label}>
          <Text numberOfLines={1} className="font-medium text-[17px] text-fg">
            {text}
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useWelcomeT } from "@/i18n/welcome-messages";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { ListIcon } from "@/ui/icons";

import { AbsorbPill, PILL } from "./absorb-pill";
import { MODULES } from "./model";

const ENTITY = 192;
const GAP = 30;
/** Du centre de la bulle de phrase au centre de l'entité. */
const TRAVEL = { x: 0, y: -(PILL / 2 + GAP + ENTITY / 2) };

const EXAMPLES = [
  { key: "expense", icon: MODULES.BUDGET.icon, tone: MODULES.BUDGET.tone },
  { key: "reading", icon: MODULES.READING.icon, tone: MODULES.READING.tone },
  { key: "task", icon: ListIcon, tone: "accent" },
  { key: "sport", icon: MODULES.SPORT.icon, tone: MODULES.SPORT.tone },
] as const;

/** Une phrase : elle se lit, se fait absorber, puis l'entité montre où elle l'a rangée. */
const PHASES = { say: 2300, absorb: 900, filed: 1700 } as const;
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

  // L'entité avale la goutte : elle gonfle, puis se repose.
  const gulp = useSharedValue(0);
  useEffect(() => {
    if (phase !== "absorb") return;
    gulp.set(
      withDelay(
        520,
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

  // L'onde ne s'efface que quand la goutte entre, et revient une fois l'icône partie :
  // l'entité n'est jamais vide.
  const listening = useSharedValue(1);
  useEffect(() => {
    if (phase === "absorb")
      listening.set(withDelay(470, withTiming(0, { duration: 200 })));
    if (phase === "say")
      listening.set(
        withDelay(
          220,
          withTiming(1, {
            duration: 320,
            easing: Easing.out(Easing.back(1.6)),
          }),
        ),
      );
  }, [phase, listening]);
  const wave = useAnimatedStyle(() => ({
    opacity: Math.min(1, listening.get()),
    transform: [{ scale: 0.5 + listening.get() * 0.5 }],
  }));

  const example = EXAMPLES[index];
  const text = t[example.key];
  const tone = colors[example.tone];

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ height: ENTITY + GAP + PILL, alignSelf: "stretch" }}
    >
      <View style={{ alignItems: "center" }}>
        <Animated.View style={body}>
          <Entity size={ENTITY} lively>
            <Animated.View style={wave}>
              <Listening />
            </Animated.View>
          </Entity>
        </Animated.View>
      </View>

      {/* Devant l'entité : la goutte entre dans la matière et s'y fond, l'icône y reste. */}
      <View style={SPOT}>
        <AbsorbPill
          key={index}
          text={text.say}
          icon={example.icon}
          tone={tone}
          absorbed={phase !== "say"}
          travel={TRAVEL}
        />
      </View>

      {phase === "filed" ? (
        <View style={SPOT}>
          <Animated.View
            key={index}
            entering={FadeInDown.duration(350)}
            exiting={FadeOut.duration(200)}
            className="flex-row items-center gap-2.5"
          >
            <BubbleIcon
              tone={example.tone === "accent" ? "entity" : example.tone}
              icon={example.icon}
              size={36}
            />
            <Text className="font-display text-xl" style={{ color: tone }}>
              {text.filed}
            </Text>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

/** Emplacement de la phrase, puis du module où elle est rangée : centré sous l'entité. */
const SPOT = {
  position: "absolute",
  left: 0,
  right: 0,
  top: ENTITY + GAP,
  height: PILL,
  alignItems: "center",
  justifyContent: "center",
} as const;

const BARS = [
  { height: 22, delay: 0 },
  { height: 40, delay: 420 },
  { height: 54, delay: 210 },
  { height: 34, delay: 560 },
  { height: 18, delay: 120 },
];

/** Onde en relief : l'entité écoute. */
function Listening() {
  return (
    <View className="flex-row items-center" style={{ gap: 7, height: 64 }}>
      {BARS.map((bar) => (
        <ListeningBar key={bar.delay} {...bar} />
      ))}
    </View>
  );
}

function ListeningBar({ height, delay }: { height: number; delay: number }) {
  const beat = useSharedValue(1);
  useEffect(() => {
    beat.set(
      withDelay(
        delay,
        withRepeat(
          withTiming(0.4, { duration: 480, easing: Easing.inOut(Easing.sin) }),
          -1,
          true,
        ),
      ),
    );
  }, [beat, delay]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: beat.get() }],
  }));
  const bar = { width: 7, height, borderRadius: 4 };
  return (
    <Animated.View style={style}>
      <View
        style={{
          ...bar,
          position: "absolute",
          left: 2,
          top: 3,
          backgroundColor: "rgba(0,0,0,0.22)",
        }}
      />
      <View style={{ ...bar, backgroundColor: "rgba(255,255,255,0.95)" }} />
    </Animated.View>
  );
}

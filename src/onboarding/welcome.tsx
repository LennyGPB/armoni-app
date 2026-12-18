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
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useWelcomeT } from "@/i18n/welcome-messages";
import { useTheme } from "@/theme/theme";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { ListIcon, type IconComponent } from "@/ui/icons";

import { MODULES } from "./model";

const ENTITY = 192;
/** Bulle de phrase : sa hauteur, son écart avec l'entité, et la goutte qu'elle devient. */
const PILL = 52;
const GAP = 30;
const DROP = 44;
const PAD = 18;
/** Icône : petite dans la bulle, grande au centre de l'entité. */
const SMALL = 22;
const ICON = 68;
/** Du centre de la bulle de phrase au centre de l'entité. */
const TRAVEL = PILL / 2 + GAP + ENTITY / 2;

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
        <Phrase
          key={index}
          text={text.say}
          icon={example.icon}
          tone={tone}
          absorbed={phase !== "say"}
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

/**
 * La phrase et son icône dans une bulle. Absorbée : la bulle se resserre en goutte à la couleur
 * du module, monte, se fond dans l'entité, et l'icône grandit en son centre.
 */
function Phrase({
  text,
  icon: Icon,
  tone,
  absorbed,
}: {
  text: string;
  icon: IconComponent;
  tone: string;
  absorbed: boolean;
}) {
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
        withTiming(1, { duration: 620, easing: Easing.inOut(Easing.cubic) }),
      ),
    );
  }, [absorbed, squeeze, rise]);

  // Calculée ici : le thread UI ne peut pas appeler `mix`.
  const from = mix(colors.bg, colors.fg, 0.14);
  const bubble = useAnimatedStyle(() => {
    const s = squeeze.get();
    const r = rise.get();
    const w = width + (DROP - width) * s;
    const h = PILL + (DROP - PILL) * s;
    return {
      position: "absolute",
      left: (width - w) / 2,
      top: (PILL - h) / 2,
      width: w,
      height: h,
      borderRadius: h / 2,
      backgroundColor: interpolateColor(s, [0, 1], [from, tone]),
      // Elle entre dans l'entité vers la moitié du trajet : elle s'étale et s'y dissout.
      opacity: 1 - Math.min(1, Math.max(0, (r - 0.45) / 0.4)),
      transform: [
        { translateY: -TRAVEL * r },
        { scaleX: 1 + Math.max(0, r - 0.45) * 2.4 },
        { scaleY: 1 + Math.sin(Math.min(1, r * 2) * Math.PI) * 0.35 },
      ],
    };
  });
  const label = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - squeeze.get() * 2.2),
  }));
  const start = PAD + SMALL / 2 - width / 2;
  const glyph = useAnimatedStyle(() => {
    const small = SMALL / ICON;
    return {
      position: "absolute",
      left: width / 2 - ICON / 2,
      top: PILL / 2 - ICON / 2,
      width: ICON,
      height: ICON,
      transform: [
        { translateX: start * (1 - squeeze.get()) },
        { translateY: -TRAVEL * rise.get() },
        { scale: small + (1 - small) * rise.get() },
      ],
    };
  });
  const tinted = useAnimatedStyle(() => ({ opacity: 1 - squeeze.get() }));
  const relief = useAnimatedStyle(() => ({ opacity: squeeze.get() }));

  return (
    <Animated.View
      entering={FadeInDown.duration(450).delay(120)}
      exiting={FadeOutUp.duration(300)}
    >
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{
          height: PILL,
          justifyContent: "center",
          paddingLeft: PAD + SMALL + 10,
          paddingRight: PAD + 2,
        }}
      >
        {width > 0 ? <Animated.View style={bubble} /> : null}
        <Animated.View style={label}>
          <Text numberOfLines={1} className="font-medium text-[17px] text-fg">
            {text}
          </Text>
        </Animated.View>
        {width > 0 ? (
          <Animated.View style={glyph}>
            <Animated.View style={tinted}>
              <Icon size={ICON} color={tone} strokeWidth={2.2} />
            </Animated.View>
            <View style={{ position: "absolute" }}>
              <Animated.View style={relief}>
                {/* Relief : ombre décalée sous le trait nacré. */}
                <View style={{ position: "absolute", left: 2, top: 3 }}>
                  <Icon
                    size={ICON}
                    color="rgba(0,0,0,0.25)"
                    strokeWidth={1.9}
                  />
                </View>
                <Icon
                  size={ICON}
                  color="rgba(255,255,255,0.96)"
                  strokeWidth={1.9}
                />
              </Animated.View>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

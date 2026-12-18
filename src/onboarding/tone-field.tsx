import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import {
  BoltIcon,
  LeafIcon,
  ListIcon,
  SmileIcon,
  type IconComponent,
} from "@/ui/icons";
import { Thread } from "@/ui/threads";

import { Cell } from "./fields";
import { TONES, useOnboardingT, type ToneKey } from "./model";

const ICONS: Record<ToneKey, IconComponent> = {
  BUDDY: SmileIcon,
  COACH: BoltIcon,
  SAGE: LeafIcon,
  ASSISTANT: ListIcon,
};

/** Allure de l'entité par ton : durée d'un battement, ampleur, balancement (degrés), saut. */
const MOOD: Record<
  ToneKey,
  { beat: number; swell: number; tilt: number; hop: number }
> = {
  BUDDY: { beat: 780, swell: 0.02, tilt: 9, hop: 5 },
  COACH: { beat: 330, swell: 0.07, tilt: 0, hop: 0 },
  SAGE: { beat: 2600, swell: 0.09, tilt: 2, hop: 2 },
  ASSISTANT: { beat: 1800, swell: 0.015, tilt: 0, hop: 0 },
};

const ENTITY = 108;
/** L'entité mord sur le haut de la bulle de dialogue. */
const OVERLAP = 34;
const BUBBLE_GAP = 34;
const CELL = 80;
const GAP = 12;

/**
 * Choix du ton : Armoni parle en direct. Toucher un ton lui fait redire son message dans ce
 * ton (mot à mot) et change son allure ; un fil liquide relie le ton choisi à sa bulle.
 */
export function ToneField({
  value,
  onChange,
}: {
  value: ToneKey;
  onChange: (value: ToneKey) => void;
}) {
  const t = useOnboardingT();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [gridTop, setGridTop] = useState(0);
  const [touched, setTouched] = useState(false);
  const cell = (width - GAP) / 2;
  const selected = TONES.indexOf(value);
  const column = selected % 2;
  const row = Math.floor(selected / 2);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {/* Sous les cellules (opaques) : du ton choisi jusqu'à la bulle. */}
      {width > 0 && gridTop > 0 ? (
        <Svg
          pointerEvents="none"
          width={width}
          height={gridTop + CELL * 2 + GAP}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          <Thread
            key={value}
            from={{
              x: cell / 2 + column * (cell + GAP),
              y: gridTop + row * (CELL + GAP) + 14,
            }}
            to={{
              x: width / 2 + (column === 0 ? -26 : 26),
              y: gridTop - BUBBLE_GAP - 10,
            }}
            width={9}
            color={colors.accent}
            animate={touched}
          />
        </Svg>
      ) : null}

      <View style={{ alignItems: "center", zIndex: 1 }}>
        <Speaker tone={value} />
      </View>
      <View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={t.options.tone[value].example}
        className="justify-center rounded-4xl border border-fg/12 bg-surface px-6 pb-6"
        style={{
          marginTop: -OVERLAP,
          paddingTop: OVERLAP + 16,
          minHeight: 196,
        }}
      >
        <Speech key={value} text={t.options.tone[value].example} />
      </View>

      <View
        accessibilityRole="radiogroup"
        onLayout={(e) => setGridTop(e.nativeEvent.layout.y)}
        className="flex-row flex-wrap"
        style={{ gap: GAP, marginTop: BUBBLE_GAP }}
      >
        {width > 0
          ? TONES.map((tone) => (
              <Cell
                key={tone}
                pressed={tone === value}
                style={{ width: cell }}
                className="h-20 flex-row items-center gap-2.5 px-3.5"
                onPress={() => {
                  setTouched(true);
                  onChange(tone);
                }}
              >
                <BubbleIcon tone="entity" icon={ICONS[tone]} size={40} />
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className="font-display text-lg leading-6 text-fg"
                  >
                    {t.options.tone[tone].name}
                  </Text>
                  <Text
                    numberOfLines={2}
                    className="text-xs leading-4 text-muted"
                  >
                    {t.options.tone[tone].description}
                  </Text>
                </View>
              </Cell>
            ))
          : null}
      </View>
    </View>
  );
}

/** Le message arrive mot à mot ; la ponctuation isolée (« ! », « : ») reste avec son mot. */
function Speech({ text }: { text: string }) {
  return (
    <View
      className="flex-row flex-wrap justify-center"
      style={{ columnGap: 5 }}
    >
      {text.split(/ (?![;:!?%])/).map((word, i) => (
        <Animated.Text
          key={i}
          entering={FadeIn.delay(160 + i * 55).duration(260)}
          className="font-display-regular text-2xl leading-8 text-fg"
        >
          {word}
        </Animated.Text>
      ))}
    </View>
  );
}

/** L'entité qui parle : son allure suit le ton, et elle sursaute quand il change. */
function Speaker({ tone }: { tone: ToneKey }) {
  const { beat, swell, tilt, hop } = MOOD[tone];
  const mood = useSharedValue(0);
  const pop = useSharedValue(0);
  useEffect(() => {
    // Le battement repart du repos : pas d'à-coup entre deux allures.
    mood.set(
      withSequence(
        withTiming(0, { duration: 160 }),
        withRepeat(
          withTiming(1, { duration: beat, easing: Easing.inOut(Easing.sin) }),
          -1,
          true,
        ),
      ),
    );
    pop.set(
      withSequence(
        withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 170 }),
      ),
    );
  }, [mood, pop, beat]);
  const style = useAnimatedStyle(() => {
    const m = mood.get();
    const scale = 1 + swell * m + 0.08 * pop.get();
    return {
      transform: [
        { translateY: -hop * Math.sin(m * Math.PI) },
        { rotate: `${(m - 0.5) * 2 * tilt}deg` },
        { scaleX: scale },
        { scaleY: scale - 0.05 * pop.get() },
      ],
    };
  });
  return (
    <Animated.View style={style}>
      <Entity size={ENTITY} fixed lively>
        <View style={{ width: GLYPH, height: GLYPH }}>
          {TONES.map((key) => (
            <Glyph key={key} icon={ICONS[key]} on={key === tone} />
          ))}
        </View>
      </Entity>
    </Animated.View>
  );
}

const GLYPH = 46;

/** Pictogramme en relief : les quatre sont superposés, seul celui du ton choisi est visible. */
function Glyph({ icon: Icon, on }: { icon: IconComponent; on: boolean }) {
  const shown = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    shown.set(
      on
        ? withSpring(1, { damping: 11, stiffness: 190 })
        : withTiming(0, { duration: 140 }),
    );
  }, [shown, on]);
  const style = useAnimatedStyle(() => ({
    position: "absolute",
    opacity: Math.min(1, shown.get()),
    transform: [{ scale: 0.4 + shown.get() * 0.6 }],
  }));
  return (
    <Animated.View style={style}>
      <View style={{ position: "absolute", left: 1.5, top: 2 }}>
        <Icon size={GLYPH} color="rgba(0,0,0,0.25)" strokeWidth={1.9} />
      </View>
      <Icon size={GLYPH} color="rgba(255,255,255,0.96)" strokeWidth={1.9} />
    </Animated.View>
  );
}

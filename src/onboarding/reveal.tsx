import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  Keyframe,
} from "react-native-reanimated";

import { ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { HighlightedText } from "@/ui/highlighted-text";
import { SparkIcon } from "@/ui/icons";

import { useOnboardingT, type Generated } from "./model";

const ENTITY = 148;
const MAX_WORDS = 5;

/** L'entité se pose, gonflée de tout ce qu'elle vient d'avaler. */
const LAND = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 1.7 }] },
  55: {
    opacity: 1,
    transform: [{ scale: 0.92 }],
    easing: Easing.out(Easing.cubic),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.inOut(Easing.quad),
  },
}).duration(800);

/** Les mots du titre sortent de l'entité, l'un après l'autre. */
const TITLE_WORD = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -46 }, { scale: 0.5 }] },
  100: {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
    easing: Easing.out(Easing.cubic),
  },
}).duration(620);

/** Ce qu'elle a retenu jaillit en gouttes, un peu plus loin que sa place, puis revient. */
const SPROUT = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -90 }, { scale: 0.2 }] },
  70: {
    opacity: 1,
    transform: [{ translateY: 5 }, { scale: 1.05 }],
    easing: Easing.out(Easing.cubic),
  },
  100: {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
    easing: Easing.inOut(Easing.quad),
  },
}).duration(620);

/** Mots clés du portrait (**entre astérisques**), sans doublon. */
function keywords(summary: string): string[] {
  const found = [...summary.matchAll(/\*\*(.+?)\*\*/g)].map(([, text]) => {
    const clean = text.trim().replace(/[.,;:!?]+$/, "");
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  });
  return [...new Set(found)].slice(0, MAX_WORDS);
}

/**
 * L'effet « waouh » : l'entité vient d'avaler les réponses, elle rend ce qu'elle a compris.
 * Le titre de départ en vedette, les mots clés en gouttes, le portrait, puis les habitudes.
 */
export function Reveal({
  generated,
  keptHabits,
  onHabitsChange,
}: {
  generated: Generated;
  keptHabits: string[];
  onHabitsChange: (habits: string[]) => void;
}) {
  const t = useOnboardingT().onboarding.reveal;
  const words = keywords(generated.aiSummary);
  const sentences = generated.aiSummary.split(/(?<=[.!?…])\s+/).filter(Boolean);
  const afterWords = 1250 + words.length * 150;

  return (
    <View className="gap-9">
      <View className="items-center gap-5">
        <Animated.View entering={LAND}>
          <Entity size={ENTITY} lively>
            <View>
              {/* Relief : ombre décalée sous le trait nacré. */}
              <View style={{ position: "absolute", left: 2, top: 3 }}>
                <SparkIcon
                  size={56}
                  color="rgba(0,0,0,0.25)"
                  strokeWidth={1.8}
                />
              </View>
              <SparkIcon
                size={56}
                color="rgba(255,255,255,0.96)"
                strokeWidth={1.8}
              />
            </View>
          </Entity>
        </Animated.View>

        <View className="items-center gap-1.5">
          <Animated.View entering={FadeIn.delay(450).duration(400)}>
            <Text className="text-center font-display-regular text-lg text-soft">
              {t.title}
            </Text>
          </Animated.View>
          {/* Ligne haute : les jambages (g, y, p) d'Outfit sont rognés sur Android sinon. */}
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${t.startTitle} : ${generated.startTitle}`}
            className="flex-row flex-wrap justify-center"
            // Étroit : les titres de 2 ou 3 mots se coupent en deux lignes équilibrées.
            style={{ columnGap: 11, maxWidth: 300 }}
          >
            {generated.startTitle.split(/\s+/).map((word, i) => (
              <Animated.Text
                key={i}
                entering={TITLE_WORD.delay(600 + i * 150)}
                className="font-display tracking-tight text-accent"
                style={{ fontSize: 46, lineHeight: 58 }}
              >
                {word}
              </Animated.Text>
            ))}
          </View>
        </View>

        {words.length > 0 ? (
          <View
            className="flex-row flex-wrap justify-center gap-2"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {words.map((word, i) => (
              <Animated.View
                key={word}
                entering={SPROUT.delay(1150 + i * 150)}
                className="rounded-full bg-accent/15 px-4 py-2"
              >
                <Text className="font-medium text-[15px] text-accent">
                  {word}
                </Text>
              </Animated.View>
            ))}
          </View>
        ) : null}
      </View>

      <Animated.View
        entering={FadeInDown.delay(afterWords).duration(450)}
        className="gap-3 rounded-4xl border border-fg/12 bg-surface p-6"
      >
        <Text className="font-display text-lg tracking-tight text-fg">
          {t.portrait}
        </Text>
        <View className="gap-2.5">
          {sentences.map((sentence, i) => (
            <Animated.Text
              key={i}
              entering={FadeIn.delay(afterWords + 250 + i * 320).duration(500)}
              className="text-fg"
              style={{ fontSize: 17, lineHeight: 27 }}
            >
              <HighlightedText text={sentence} />
            </Animated.Text>
          ))}
        </View>
      </Animated.View>

      {generated.suggestedHabits.length > 0 ? (
        <Animated.View
          entering={FadeInDown.delay(afterWords + 350).duration(450)}
        >
          <ChipGroup
            label={t.habits}
            hint={t.habitsHint}
            options={generated.suggestedHabits.map((habit) => ({
              value: habit,
              label: habit,
            }))}
            value={keptHabits}
            multiple
            onChange={onHabitsChange}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

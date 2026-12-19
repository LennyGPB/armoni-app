import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { LinkedBlocks } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { GlassSheet } from "@/ui/glass-sheet";
import { HeartIcon, LeafIcon, ListIcon, MinusIcon, PlusIcon } from "@/ui/icons";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

import {
  fmt,
  quantityLabel,
  useFoodAction,
  type Ingredient,
  type Recipe,
} from "./model";

/** Temps, personnes, protéiné : en pastilles. */
export function RecipeFacts({
  recipe,
  servings = true,
}: {
  recipe: Recipe;
  servings?: boolean;
}) {
  const t = useFoodT().recipe;
  const own = useFoodOwnT();
  return (
    <View className="flex-row flex-wrap gap-2">
      {[
        fmt(t.minutes, { count: recipe.minutes }),
        servings ? fmt(t.servings, { count: recipe.servings }) : null,
        recipe.protein ? own.protein : null,
      ]
        .filter(Boolean)
        .map((label) => (
          <View key={label} className="rounded-full bg-food/10 px-3 py-1">
            <Text className="text-sm font-medium text-food">{label}</Text>
          </View>
        ))}
    </View>
  );
}

/** Cœur : garde la recette (ou la retire). */
export function FavoriteButton({
  recipe,
  favorite,
}: {
  recipe: Recipe;
  favorite: boolean;
}) {
  const t = useFoodT().recipe;
  const { colors } = useTheme();
  const toggle = useFoodAction("toggleFavorite", (r: Recipe) => [r]);
  // Le temps que la page se recharge, le cœur montre déjà le résultat.
  const on = toggle.isPending ? !favorite : favorite;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? t.unfavorite : t.favorite}
      hitSlop={6}
      disabled={toggle.isPending}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        toggle.mutate(recipe);
      }}
      className="size-11 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
    >
      <HeartIcon size={20} color={on ? colors.food : colors.fg} filled={on} />
    </Pressable>
  );
}

/** Ingrédients (recalculés pour plus ou moins de personnes) et étapes numérotées. */
export function RecipeBlocks({
  recipe,
  people,
  onPeople,
}: {
  recipe: Recipe;
  people: number;
  onPeople: (people: number) => void;
}) {
  const t = useFoodT().recipe;
  const own = useFoodOwnT();
  const { colors } = useTheme();
  return (
    <LinkedBlocks>
      <ToneBlock
        tone="food"
        icon={LeafIcon}
        title={t.ingredients}
        aside={
          <View className="flex-row items-center gap-1">
            <Step
              label={own.less}
              disabled={people <= 1}
              onPress={() => onPeople(people - 1)}
            >
              <MinusIcon size={14} color={colors.fg} strokeWidth={2.4} />
            </Step>
            <Text
              accessibilityLiveRegion="polite"
              className="px-1 text-sm font-semibold text-food"
            >
              {fmt(t.servings, { count: people })}
            </Text>
            <Step
              label={own.more}
              disabled={people >= 12}
              onPress={() => onPeople(people + 1)}
            >
              <PlusIcon size={14} color={colors.fg} strokeWidth={2.4} />
            </Step>
          </View>
        }
      >
        <ThreadList
          color={colors.food}
          items={recipe.ingredients.map((i, index) => ({
            key: `${index}-${i.name}`,
            content: (
              <View className="flex-row items-baseline justify-between gap-3">
                <Text className="flex-1 text-base text-fg">{i.name}</Text>
                <Text className="font-display text-sm text-food">
                  {quantityLabel(i, people / recipe.servings)}
                </Text>
              </View>
            ),
          }))}
        />
      </ToneBlock>
      <ToneBlock tone="food" icon={ListIcon} title={t.steps}>
        <ThreadList
          color={colors.food}
          items={recipe.steps.map((step, index) => ({
            key: String(index),
            mark: String(index + 1),
            content: (
              <Text className="text-base leading-6 text-fg">{step}</Text>
            ),
          }))}
        />
      </ToneBlock>
    </LinkedBlocks>
  );
}

function Step({
  label,
  disabled,
  onPress,
  children,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      className={`size-9 items-center justify-center rounded-full border border-fg/8 bg-surface ${disabled ? "opacity-30" : "active:opacity-60"}`}
    >
      {children}
    </Pressable>
  );
}

/** Une recette hors du planning (favorite, idée) : à lire dans une feuille, l'action en pied. */
export function RecipeSheet({
  recipe,
  favorite,
  onClose,
  children,
}: {
  recipe: Recipe;
  favorite: boolean;
  onClose: () => void;
  children?: ReactNode;
}) {
  const [people, setPeople] = useState(recipe.servings);
  return (
    <GlassSheet open onClose={onClose}>
      <ScrollView contentContainerClassName="gap-5 pb-2">
        <View className="flex-row items-start gap-4">
          <View className="flex-1 gap-3">
            <Text className="font-display text-[28px] leading-9 tracking-tight text-fg">
              {recipe.title}
            </Text>
            <RecipeFacts recipe={recipe} servings={false} />
          </View>
          <FavoriteButton recipe={recipe} favorite={favorite} />
        </View>
        <RecipeBlocks recipe={recipe} people={people} onPeople={setPeople} />
      </ScrollView>
      {children}
    </GlassSheet>
  );
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Ingrédients cités dans une étape (premier mot du nom, au singulier). */
export function stepIngredients(step: string, ingredients: Ingredient[]) {
  const text = plain(step);
  return ingredients.filter((i) => {
    const word = plain(i.name)
      .split(/[^a-z0-9]+/)
      .find((w) => w.length >= 3);
    return word ? text.includes(word.replace(/[sx]$/, "")) : false;
  });
}

/** « Laisse mijoter 10 à 12 min » → 10 (le plus court : on vérifie, puis on prolonge). */
export function stepMinutes(step: string): number | null {
  const match = /(\d+)(?:\s*(?:-|–|à|to)\s*\d+)?\s*min/i.exec(step);
  const minutes = match ? Number(match[1]) : 0;
  return minutes >= 1 && minutes <= 240 ? minutes : null;
}

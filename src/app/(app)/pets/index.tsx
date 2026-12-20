import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { usePetsT } from "@/i18n/pets-messages";
import { whenIn } from "@/modules/cards";
import { fmt, formatDay } from "@/modules/life";
import { Meals, WeightLine } from "@/modules/pets/parts";
import { CareSheet, PetSheet, WeightSheet } from "@/modules/pets/sheets";
import {
  CARE_ICONS,
  careTitle,
  formatWeight,
  SPECIES_ICONS,
  useCareDone,
  usePets,
  type Care,
  type Pet,
} from "@/modules/pets/model";
import { TonePill } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { AddRow } from "@/ui/add-row";
import { BubbleIcon } from "@/ui/bubble-icon";
import { CheckChain } from "@/ui/check-chain";
import { ChipGroup } from "@/ui/chips";
import { GAP } from "@/ui/gap";
import { Hero } from "@/ui/hero";
import {
  CalendarIcon,
  ChartIcon,
  FoodIcon,
  ListIcon,
  PawIcon,
  PencilIcon,
} from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

type Sheet =
  | { kind: "pet"; pet: Pet | null }
  | { kind: "care"; care: Care | null }
  | { kind: "weight" };

/** Animaux : un à la fois ; ses repas du jour, ce qui arrive, son poids. */
export default function PetsScreen() {
  const t = usePetsT();
  const { data, isPending, refetch, isRefetching } = usePets();
  const [picked, setPicked] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const pet = data?.pets.find((p) => p.id === picked) ?? data?.pets[0] ?? null;
  const close = () => setSheet(null);
  return (
    <Page
      title={t.title}
      backLabel={t.back}
      refreshing={isRefetching && !isPending}
      onRefresh={() => void refetch()}
      footer={
        data ? (
          <LiquidButton
            label={pet ? t.addCare : t.addFirst}
            onPress={() =>
              setSheet(
                pet ? { kind: "care", care: null } : { kind: "pet", pet: null },
              )
            }
          />
        ) : null
      }
    >
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </>
      ) : !data ? (
        <LoadError onRetry={() => void refetch()} />
      ) : pet ? (
        <>
          {data.pets.length > 1 ? (
            <ChipGroup
              linked
              options={data.pets.map((p) => ({
                value: p.id,
                label: p.name,
                icon: SPECIES_ICONS[p.species],
              }))}
              value={[pet.id]}
              onChange={(next) => next[0] && setPicked(next[0])}
            />
          ) : null}
          <PetView
            key={pet.id}
            pet={pet}
            today={data.today}
            onSheet={setSheet}
          />
          <AddRow
            label={t.add}
            onPress={() => setSheet({ kind: "pet", pet: null })}
          />
        </>
      ) : (
        <Hero
          tone="pets"
          icon={PawIcon}
          title={t.emptyTitle}
          body={t.emptyBody}
        />
      )}
      {data && sheet?.kind === "pet" ? (
        <PetSheet
          pet={sheet.pet}
          first={data.pets.length === 0 ? data.first : undefined}
          onClose={close}
        />
      ) : null}
      {data && pet && sheet?.kind === "care" ? (
        <CareSheet
          pet={pet}
          care={sheet.care}
          today={data.today}
          onClose={close}
        />
      ) : null}
      {pet && sheet?.kind === "weight" ? (
        <WeightSheet pet={pet} onClose={close} />
      ) : null}
    </Page>
  );
}

/** « 3 ans », « 5 mois ». */
function useAge(birthDate: string | null, today: string): string | null {
  const t = usePetsT();
  if (!birthDate || birthDate > today) return null;
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [y, m, d] = today.split("-").map(Number);
  const months = (y - by) * 12 + (m - bm) - (d < bd ? 1 : 0);
  return months >= 12
    ? fmt(t.age, { years: Math.floor(months / 12) })
    : fmt(t.months, { count: Math.max(0, months) });
}

function PetView({
  pet,
  today,
  onSheet,
}: {
  pet: Pet;
  today: string;
  onSheet: (sheet: Sheet) => void;
}) {
  const t = usePetsT();
  const { colors } = useTheme();
  const tone = colors.pets;
  const age = useAge(pet.birthDate, today);
  const careDone = useCareDone();
  const last = pet.weights.at(-1);
  const first = pet.weights[0];
  const change = last && first ? last.grams - first.grams : 0;
  return (
    <Animated.View entering={FadeInDown.duration(300)} style={{ gap: GAP }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={fmt(t.edit, { name: pet.name })}
        onPress={() => onSheet({ kind: "pet", pet })}
        className="flex-row items-center gap-4 pb-2 active:opacity-70"
      >
        <BubbleIcon
          tone="pets"
          icon={SPECIES_ICONS[pet.species]}
          size={84}
          lively
        />
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="font-display text-[32px] leading-10 tracking-tight text-fg"
          >
            {pet.name}
          </Text>
          <Text className="text-base text-soft">
            {[age, last ? formatWeight(last.grams) : null]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </View>
        <PencilIcon size={20} color={colors.muted} />
      </Pressable>

      <ToneBlock
        tone="pets"
        icon={FoodIcon}
        title={
          pet.fed.length >= pet.mealsPerDay
            ? fmt(t.allFed, { name: pet.name })
            : t.meals
        }
        aside={
          <TonePill
            color={tone}
            label={`${pet.fed.length}/${pet.mealsPerDay}`}
          />
        }
      >
        <Meals pet={pet} />
      </ToneBlock>

      <ToneBlock tone="pets" icon={CalendarIcon} title={t.cares}>
        {pet.upcoming.length === 0 ? (
          <Text className="pb-1 text-base leading-6 text-soft">{t.noCare}</Text>
        ) : (
          <CheckChain
            rows={pet.upcoming.map((care) => {
              const title = careTitle(care);
              return {
                key: care.id,
                done: care.done,
                label: fmt(t.doneCare, { title }),
                onToggle: () =>
                  careDone.mutate({ id: care.id, done: !care.done }),
                content: (
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      className={`font-medium text-base ${care.done ? "text-muted line-through" : "text-fg"}`}
                    >
                      {title}
                    </Text>
                    <Text className="text-sm text-muted">
                      {[formatDay(care.day), care.time]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                ),
                aside: (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={fmt(t.editCare, { title })}
                    hitSlop={8}
                    onPress={() => onSheet({ kind: "care", care })}
                    className="active:opacity-60"
                  >
                    <TonePill
                      color={care.inDays < 0 ? colors.danger : tone}
                      label={whenIn(care.inDays)}
                    />
                  </Pressable>
                ),
              };
            })}
          />
        )}
        {careDone.isError ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {t.error}
          </Text>
        ) : null}
      </ToneBlock>

      <ToneBlock
        tone="pets"
        icon={ChartIcon}
        title={t.weight}
        aside={
          last ? (
            <TonePill color={tone} label={formatWeight(last.grams)} />
          ) : null
        }
      >
        {pet.weights.length > 1 && first ? (
          <View className="gap-1 pb-1">
            <WeightLine weights={pet.weights} color={tone} />
            <Text className="text-sm text-soft">
              {change === 0
                ? fmt(t.stable, {
                    day: formatDay(first.day, {
                      day: "numeric",
                      month: "long",
                    }),
                  })
                : fmt(t.since, {
                    sign: change > 0 ? "+" : "−",
                    kg: formatWeight(Math.abs(change)),
                    day: formatDay(first.day, {
                      day: "numeric",
                      month: "long",
                    }),
                  })}
            </Text>
          </View>
        ) : (
          <Text className="text-base leading-6 text-soft">
            {fmt(t.noWeight, { name: pet.name })}
          </Text>
        )}
        <AddRow label={t.weigh} onPress={() => onSheet({ kind: "weight" })} />
      </ToneBlock>

      {pet.done.length > 0 ? (
        <ToneBlock tone="pets" icon={ListIcon} title={t.history}>
          <ThreadList
            color={tone}
            items={pet.done.slice(0, 6).map((care) => {
              const Icon = CARE_ICONS[care.kind];
              return {
                key: care.id,
                content: (
                  <Text className="text-base leading-6 text-fg">
                    {careTitle(care)}
                    <Text className="text-sm text-muted">
                      {`  ${formatDay(care.day, { day: "numeric", month: "short", year: "numeric" })}`}
                    </Text>
                  </Text>
                ),
                aside: <Icon size={18} color={colors.muted} />,
              };
            })}
          />
        </ToneBlock>
      ) : null}
    </Animated.View>
  );
}

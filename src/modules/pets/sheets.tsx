import { useState } from "react";
import { ScrollView, Text, useWindowDimensions, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { usePetsT } from "@/i18n/pets-messages";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { DateInput } from "@/ui/date-input";
import { GlassSheet } from "@/ui/glass-sheet";
import { LiquidButton } from "@/ui/liquid-button";
import { RangeCalendar } from "@/ui/range-calendar";

import { fmt } from "../life";
import {
  CARE_ICONS,
  CARE_KINDS,
  DEFAULT_REPEAT,
  SPECIES,
  SPECIES_ICONS,
  useDeleteCare,
  useDeletePet,
  useSaveCare,
  useSavePet,
  useWeigh,
  type Care,
  type Pet,
  type PetsPage,
} from "./model";

/** Présenter un animal, ou corriger sa fiche. */
export function PetSheet({
  pet,
  first,
  onClose,
}: {
  pet: Pet | null;
  /** Ce qui a déjà été dit à l'onboarding. */
  first?: PetsPage["first"];
  onClose: () => void;
}) {
  const t = usePetsT();
  const { height } = useWindowDimensions();
  const species = LIFE_MESSAGES[deviceLocale].registry.PETS.questions.species;
  const [name, setName] = useState(pet?.name ?? first?.name ?? "");
  const [kind, setKind] = useState(
    pet?.species ?? SPECIES.find((s) => s === first?.species) ?? "dog",
  );
  const [meals, setMeals] = useState(pet?.mealsPerDay ?? 2);
  const [birth, setBirth] = useState<string | null | undefined>(
    pet?.birthDate ?? null,
  );
  const [sure, setSure] = useState(false);
  const save = useSavePet();
  const remove = useDeletePet();
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">
        {pet ? pet.name : t.sheet.newPet}
      </Text>
      <ScrollView
        style={{ maxHeight: height * 0.56 }}
        contentContainerStyle={{ gap: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BareInput
          accessibilityLabel={t.sheet.name}
          placeholder={t.sheet.name}
          value={name}
          maxLength={40}
          onChangeText={setName}
        />
        <ChipGroup
          label={t.sheet.species}
          options={SPECIES.map((value) => ({
            value,
            label: species.options[value],
            icon: SPECIES_ICONS[value],
          }))}
          value={[kind]}
          onChange={(next) =>
            setKind(SPECIES.find((s) => s === next[0]) ?? kind)
          }
        />
        <ChipGroup
          label={t.sheet.meals}
          linked
          options={["1", "2", "3", "4", "5"].map((value) => ({
            value,
            label: value,
          }))}
          value={[String(meals)]}
          onChange={(next) => setMeals(Number(next[0] ?? meals))}
        />
        <View className="gap-1">
          <Text className="font-medium text-sm text-soft">{t.sheet.birth}</Text>
          <DateInput
            label={t.sheet.birth}
            value={birth ?? null}
            onChange={setBirth}
          />
        </View>
      </ScrollView>
      {save.isError || remove.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
      <View className="gap-3">
        {pet ? (
          <Button
            variant="ghost"
            label={
              sure
                ? t.sheet.deleteConfirm
                : fmt(t.sheet.delete, { name: pet.name })
            }
            loading={remove.isPending}
            onPress={() =>
              sure
                ? remove.mutate(pet.id, { onSuccess: onClose })
                : setSure(true)
            }
          />
        ) : null}
        <LiquidButton
          label={t.sheet.save}
          disabled={!name.trim() || birth === undefined}
          loading={save.isPending}
          onPress={() =>
            save.mutate(
              {
                id: pet?.id ?? null,
                pet: {
                  name: name.trim(),
                  species: kind,
                  mealsPerDay: meals,
                  birthDate: birth ?? null,
                },
              },
              { onSuccess: onClose },
            )
          }
        />
      </View>
    </GlassSheet>
  );
}

const REPEATS = ["none", "1", "3", "6", "12"] as const;

/** Prévoir un soin, ou le déplacer. */
export function CareSheet({
  pet,
  care,
  today,
  onClose,
}: {
  pet: Pet;
  care: Care | null;
  today: string;
  onClose: () => void;
}) {
  const t = usePetsT();
  const { height } = useWindowDimensions();
  const kinds = LIFE_MESSAGES[deviceLocale].care;
  const [kind, setKind] = useState(care?.kind ?? null);
  const [title, setTitle] = useState(care?.title ?? "");
  const [day, setDay] = useState(care?.day ?? null);
  const [repeat, setRepeat] = useState(care?.repeatMonths ?? null);
  const save = useSaveCare();
  const remove = useDeleteCare();
  const known = REPEATS.find((r) => r === String(repeat ?? "none"));
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{t.addCare}</Text>
      <ScrollView
        style={{ maxHeight: height * 0.58 }}
        contentContainerStyle={{ gap: 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ChipGroup
          options={CARE_KINDS.map((value) => ({
            value,
            label: kinds[value],
            icon: CARE_ICONS[value],
          }))}
          value={kind ? [kind] : []}
          onChange={(next) => {
            const picked = CARE_KINDS.find((k) => k === next[0]);
            if (!picked) return;
            setKind(picked);
            setRepeat(DEFAULT_REPEAT[picked]);
          }}
        />
        {kind ? (
          <>
            <BareInput
              accessibilityLabel={t.sheet.detail}
              placeholder={t.sheet.detail}
              value={title}
              maxLength={80}
              onChangeText={setTitle}
            />
            <View className="gap-3">
              <Text className="font-display text-xl text-fg">
                {t.sheet.when}
              </Text>
              <RangeCalendar
                single
                today={today}
                value={{ start: day, end: null }}
                onChange={(next) => setDay(next.start)}
                labels={{ previous: t.sheet.previous, next: t.sheet.next }}
              />
            </View>
            <ChipGroup
              label={t.sheet.repeat}
              options={REPEATS.map((value) => ({
                value,
                label: t.sheet.repeats[value],
              }))}
              value={known ? [known] : []}
              onChange={(next) =>
                setRepeat(
                  !next[0] || next[0] === "none" ? null : Number(next[0]),
                )
              }
            />
          </>
        ) : null}
      </ScrollView>
      {save.isError || remove.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
      <View className="gap-3">
        {care ? (
          <Button
            variant="ghost"
            label={t.sheet.deleteCare}
            loading={remove.isPending}
            onPress={() => remove.mutate(care.id, { onSuccess: onClose })}
          />
        ) : null}
        <LiquidButton
          label={t.sheet.save}
          disabled={!kind || !day}
          loading={save.isPending}
          onPress={() =>
            kind &&
            day &&
            save.mutate(
              {
                petId: pet.id,
                careId: care?.id ?? null,
                care: {
                  kind,
                  title: title.trim() || null,
                  date: day,
                  time: care?.time ?? null,
                  repeatMonths: repeat,
                },
              },
              { onSuccess: onClose },
            )
          }
        />
      </View>
    </GlassSheet>
  );
}

/** Le poids du jour, en kilos. */
export function WeightSheet({
  pet,
  onClose,
}: {
  pet: Pet;
  onClose: () => void;
}) {
  const t = usePetsT();
  const { colors } = useTheme();
  const [text, setText] = useState("");
  const weigh = useWeigh();
  const grams = Math.round(Number(text.replace(",", ".")) * 1000);
  const valid = grams >= 1 && grams <= 200_000;
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">
        {fmt(t.sheet.weight, { name: pet.name })}
      </Text>
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <BareInput
            autoFocus
            accessibilityLabel={fmt(t.sheet.weight, { name: pet.name })}
            placeholder="0"
            keyboardType="decimal-pad"
            maxLength={6}
            value={text}
            onChangeText={(raw) => setText(raw.replace(/[^\d.,]/g, ""))}
          />
        </View>
        <Text
          className="font-display text-2xl"
          style={{ color: colors.accent }}
        >
          {t.sheet.kg}
        </Text>
      </View>
      {weigh.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
      <LiquidButton
        label={t.sheet.save}
        disabled={!valid}
        loading={weigh.isPending}
        onPress={() =>
          weigh.mutate({ id: pet.id, grams }, { onSuccess: onClose })
        }
      />
    </GlassSheet>
  );
}

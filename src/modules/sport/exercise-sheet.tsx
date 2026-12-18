import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import {
  useSportSessionT,
  type SportSessionMessages,
} from "@/i18n/sport-session-messages";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { MinusIcon, PlusIcon } from "@/ui/icons";

import type { ExerciseInput } from "./model";

const DEFAULT: ExerciseInput = {
  name: "",
  description: "",
  sets: 3,
  reps: 10,
  durationSec: null,
  weightKg: null,
  restSec: 60,
};

/** Exercices courants : un tap remplit la fiche avec des valeurs de départ. */
const IDEAS: Record<
  keyof SportSessionMessages["ideas"],
  Partial<ExerciseInput>
> = {
  pushups: {},
  squats: { reps: 12 },
  pullups: { reps: 6, restSec: 90 },
  bench: { weightKg: 20, restSec: 90 },
  deadlift: { reps: 8, weightKg: 20, restSec: 90 },
  row: { weightKg: 15 },
  lunges: { reps: 12 },
  curls: { weightKg: 8 },
  plank: { reps: null, durationSec: 30, restSec: 45 },
  run: { sets: 1, reps: null, durationSec: 1200, restSec: 0 },
};

/** Au-delà, la durée se règle en minutes. */
const LONG = 120;

/** Un exercice de la séance : nom, puis quatre réglages au pouce. */
export function ExerciseSheet({
  initial,
  onClose,
  onSave,
}: {
  /** Absent : nouvel exercice. */
  initial?: ExerciseInput;
  onClose: () => void;
  onSave: (exercise: ExerciseInput) => void;
}) {
  const t = useSportSessionT();
  const [form, setForm] = useState<ExerciseInput>(initial ?? DEFAULT);
  const patch = (next: Partial<ExerciseInput>) =>
    setForm((f) => ({ ...f, ...next }));
  const timed = form.reps === null;
  const seconds = form.durationSec ?? 30;
  const ideas = Object.keys(IDEAS) as (keyof typeof IDEAS)[];

  return (
    <GlassSheet open onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 560 }}
      >
        <Text className="font-display text-2xl text-fg">{t.exercise}</Text>
        <BareInput
          accessibilityLabel={t.exercise}
          placeholder={t.exercisePlaceholder}
          value={form.name}
          onChangeText={(name) => patch({ name })}
          maxLength={80}
        />
        {!initial ? (
          <ChipGroup
            options={ideas.map((key) => ({ value: key, label: t.ideas[key] }))}
            value={ideas.filter((key) => t.ideas[key] === form.name)}
            onChange={([key]) =>
              setForm(
                key
                  ? {
                      ...DEFAULT,
                      ...IDEAS[key as keyof typeof IDEAS],
                      name: t.ideas[key as keyof typeof IDEAS],
                    }
                  : DEFAULT,
              )
            }
          />
        ) : null}
        <ChipGroup
          linked
          options={[
            { value: "reps", label: t.mode.reps },
            { value: "time", label: t.mode.time },
          ]}
          value={[timed ? "time" : "reps"]}
          onChange={([mode]) => {
            if (mode === "time" && !timed)
              patch({
                reps: null,
                durationSec: 30,
                weightKg: null,
                kind: undefined,
              });
            if (mode === "reps" && timed)
              patch({ reps: 10, durationSec: null, kind: undefined });
          }}
        />
        <View className="flex-row gap-3">
          <Stepper
            label={t.sets}
            value={form.sets}
            onLess={() => patch({ sets: Math.max(1, form.sets - 1) })}
            onMore={() => patch({ sets: Math.min(8, form.sets + 1) })}
          />
          {timed ? (
            <Stepper
              label={seconds >= LONG ? t.minutes : t.seconds}
              value={seconds >= LONG ? Math.round(seconds / 6) / 10 : seconds}
              onLess={() =>
                patch({
                  durationSec:
                    seconds > LONG
                      ? Math.max(LONG, seconds - 60)
                      : Math.max(5, seconds - 5),
                })
              }
              onMore={() =>
                patch({
                  durationSec: Math.min(
                    7200,
                    seconds >= LONG ? seconds + 60 : seconds + 5,
                  ),
                })
              }
            />
          ) : (
            <Stepper
              label={t.reps}
              value={form.reps ?? 10}
              onLess={() => patch({ reps: Math.max(1, (form.reps ?? 10) - 1) })}
              onMore={() =>
                patch({ reps: Math.min(50, (form.reps ?? 10) + 1) })
              }
            />
          )}
        </View>
        <View className="flex-row gap-3">
          {!timed ? (
            <Stepper
              label={t.weight}
              value={form.weightKg ?? 0}
              onLess={() =>
                patch({
                  weightKg: Math.max(0, (form.weightKg ?? 0) - 2.5) || null,
                })
              }
              onMore={() =>
                patch({ weightKg: Math.min(400, (form.weightKg ?? 0) + 2.5) })
              }
            />
          ) : null}
          <Stepper
            label={t.rest}
            value={form.restSec}
            onLess={() => patch({ restSec: Math.max(0, form.restSec - 15) })}
            onMore={() => patch({ restSec: Math.min(300, form.restSec + 15) })}
          />
        </View>
      </ScrollView>
      <Button
        label={initial ? t.update : t.add}
        disabled={!form.name.trim()}
        onPress={() => onSave({ ...form, name: form.name.trim() })}
      />
    </GlassSheet>
  );
}

function Stepper({
  label,
  value,
  onLess,
  onMore,
}: {
  label: string;
  value: number;
  onLess: () => void;
  onMore: () => void;
}) {
  const t = useSportSessionT();
  const { colors } = useTheme();
  return (
    <View className="flex-1 gap-2 rounded-3xl border border-fg/12 p-3">
      <Text className="text-center text-xs text-muted">{label}</Text>
      <View className="flex-row items-center justify-between">
        <Round label={`${label} : ${t.less}`} onPress={onLess}>
          <MinusIcon size={18} color={colors.fg} />
        </Round>
        <Text className="font-display text-2xl text-fg">{value}</Text>
        <Round label={`${label} : ${t.more}`} onPress={onMore}>
          <PlusIcon size={18} color={colors.fg} />
        </Round>
      </View>
    </View>
  );
}

function Round({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      className="size-11 items-center justify-center rounded-full border border-fg/12 bg-surface active:opacity-60"
    >
      {children}
    </Pressable>
  );
}

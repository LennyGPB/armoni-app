import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { useRoutinesT } from "@/i18n/routines-messages";
import { rpcOk } from "@/lib/rpc";
import { aspirationKey, aspirationLabel } from "@/onboarding/aspiration";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";

import {
  DURATIONS,
  fmt,
  HABIT_FREQUENCIES,
  HABIT_MOMENTS,
  useRoutinesMutation,
  WEEKDAYS,
  weekdayShort,
  type HabitFrequency,
  type HabitInput,
  type HabitMoment,
} from "./model";

const EMPTY: HabitInput = {
  name: "",
  frequency: "DAILY",
  timesPerWeek: 3,
  weekdays: [1, 3, 5],
  moment: null,
  targetMinutes: null,
  aspiration: null,
};
const NONE = "none";

function Label({ children }: { children: string }) {
  return <Text className="text-sm font-semibold text-muted">{children}</Text>;
}

/** Création ou édition d'une habitude (feuille en verre). */
export function HabitSheet({
  open,
  onClose,
  habitId,
  initial,
  aspirations,
}: {
  open: boolean;
  onClose: () => void;
  /** Absent : création. */
  habitId?: string;
  initial?: HabitInput;
  aspirations: string[];
}) {
  const t = useRoutinesT();
  const [form, setForm] = useState<HabitInput>(initial ?? EMPTY);
  const save = useRoutinesMutation((input: HabitInput) =>
    habitId
      ? rpcOk("routines", "updateHabit", habitId, input)
      : rpcOk("routines", "createHabit", input),
  );
  const set = <K extends keyof HabitInput>(key: K, value: HabitInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const valid =
    form.name.trim().length > 0 &&
    (form.frequency !== "WEEKDAYS" || form.weekdays.length > 0);

  return (
    <GlassSheet open={open} onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 560 }}
      >
        <Text className="font-display text-2xl text-fg">
          {habitId ? t.sheet.editTitle : t.sheet.createTitle}
        </Text>
        <BareInput
          accessibilityLabel={t.sheet.name}
          placeholder={t.sheet.namePlaceholder}
          value={form.name}
          onChangeText={(name) => set("name", name)}
          maxLength={80}
          autoFocus={!habitId}
        />

        <View className="gap-2">
          <Label>{t.sheet.frequency}</Label>
          <ChipGroup
            linked
            options={HABIT_FREQUENCIES.map((f) => ({
              value: f,
              label: t.frequencyOptions[f],
            }))}
            value={[form.frequency]}
            onChange={(v) => v[0] && set("frequency", v[0] as HabitFrequency)}
          />
        </View>

        {form.frequency === "WEEKLY" ? (
          <View className="gap-2">
            <Label>{t.sheet.times}</Label>
            <ChipGroup
              linked
              options={[1, 2, 3, 4, 5, 6].map((n) => ({
                value: String(n),
                label: fmt(t.timesOption, { count: n }),
              }))}
              value={[String(form.timesPerWeek)]}
              onChange={(v) => v[0] && set("timesPerWeek", Number(v[0]))}
            />
          </View>
        ) : null}

        {form.frequency === "WEEKDAYS" ? (
          <View className="gap-2">
            <Label>{t.sheet.days}</Label>
            <ChipGroup
              multiple
              options={WEEKDAYS.map((d) => ({
                value: String(d),
                label: weekdayShort(d),
              }))}
              value={form.weekdays.map(String)}
              onChange={(v) =>
                set(
                  "weekdays",
                  v.map(Number).sort((a, b) => a - b),
                )
              }
            />
          </View>
        ) : null}

        <View className="gap-2">
          <Label>{t.sheet.moment}</Label>
          <ChipGroup
            linked
            options={[
              { value: NONE, label: t.moments.ANYTIME },
              ...HABIT_MOMENTS.map((m) => ({ value: m, label: t.moments[m] })),
            ]}
            value={[form.moment ?? NONE]}
            onChange={(v) =>
              set(
                "moment",
                !v[0] || v[0] === NONE ? null : (v[0] as HabitMoment),
              )
            }
          />
        </View>

        <View className="gap-2">
          <Label>{t.sheet.duration}</Label>
          <ChipGroup
            linked
            options={[
              { value: NONE, label: t.sheet.none },
              ...DURATIONS.map((m) => ({
                value: String(m),
                label: fmt(t.minutes, { count: m }),
              })),
            ]}
            value={[form.targetMinutes ? String(form.targetMinutes) : NONE]}
            onChange={(v) =>
              set("targetMinutes", !v[0] || v[0] === NONE ? null : Number(v[0]))
            }
          />
        </View>

        {aspirations.length > 0 ? (
          <View className="gap-2">
            <Label>{t.sheet.aspiration}</Label>
            <ChipGroup
              linked
              options={[
                { value: NONE, label: t.sheet.none },
                ...aspirations.map((a) => ({
                  value: aspirationKey(a),
                  label: aspirationLabel(a),
                })),
              ]}
              value={[form.aspiration ? aspirationKey(form.aspiration) : NONE]}
              onChange={(v) =>
                set("aspiration", !v[0] || v[0] === NONE ? null : v[0])
              }
            />
          </View>
        ) : null}

        {save.isError ? (
          <Text className="rounded-2xl bg-danger/12 px-4 py-3 text-sm text-danger">
            {t.sheet.error}
          </Text>
        ) : null}
      </ScrollView>
      <Button
        label={habitId ? t.sheet.update : t.sheet.save}
        disabled={!valid}
        loading={save.isPending}
        onPress={() =>
          save.mutate(
            { ...form, name: form.name.trim() },
            {
              onSuccess: () => {
                if (!habitId) setForm(EMPTY);
                onClose();
              },
            },
          )
        }
      />
    </GlassSheet>
  );
}

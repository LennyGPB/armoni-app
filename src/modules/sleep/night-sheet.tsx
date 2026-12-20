import { useState } from "react";
import { ScrollView, Text, useWindowDimensions, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { useSleepT } from "@/i18n/sleep-messages";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ChipGroup } from "@/ui/chips";
import { FaceRow } from "@/ui/face-row";
import { GlassSheet } from "@/ui/glass-sheet";
import { LiquidButton } from "@/ui/liquid-button";
import { TimeStepper } from "@/ui/time-stepper";

import { formatDay, formatMinutes, minutesBetween, shiftClock } from "../life";
import {
  FACTOR_ICONS,
  FACTORS,
  useDeleteNight,
  useSaveNight,
  type Night,
  type SleepPage,
} from "./model";

/** Noter ou corriger une nuit : deux heures, un visage, ce qu'il y a eu la veille. */
export function NightSheet({
  page,
  day,
  night,
  onClose,
}: {
  page: SleepPage;
  /** Jour du réveil. */
  day: string;
  night: Night | null;
  onClose: () => void;
}) {
  const t = useSleepT();
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const labels = LIFE_MESSAGES[deviceLocale].dump.sleepFactors;
  // Les heures habituelles pour partir ; une durée seule : on part du réveil.
  const usual = page.rhythm ?? { bedTime: "23:00", wakeTime: "07:00" };
  const firstWake = night?.wakeTime ?? usual.wakeTime;
  const [wakeTime, setWake] = useState(firstWake);
  const [bedTime, setBed] = useState(
    night?.bedTime ??
      (night?.durationMin
        ? shiftClock(firstWake, -night.durationMin)
        : usual.bedTime),
  );
  const [quality, setQuality] = useState(night?.quality ?? null);
  const [factors, setFactors] = useState(night?.factors ?? []);
  const save = useSaveNight();
  const remove = useDeleteNight();
  const minutes = minutesBetween(bedTime, wakeTime);
  const possible = minutes >= 30 && minutes <= 16 * 60;

  return (
    <GlassSheet open onClose={onClose}>
      <ScrollView
        style={{ maxHeight: height * 0.62 }}
        contentContainerStyle={{ gap: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center gap-0.5">
          <Text className="text-sm text-muted">
            {day === page.today
              ? t.tonight
              : formatDay(day, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
          </Text>
          <Text
            className="font-display text-[44px] leading-[56px] tracking-tight text-fg"
            style={possible ? undefined : { color: colors.danger }}
          >
            {formatMinutes(minutes)}
          </Text>
        </View>
        <View className="flex-row gap-6">
          <TimeStepper
            label={t.sheet.bed}
            value={bedTime}
            onShift={(m) => setBed(shiftClock(bedTime, m))}
          />
          <TimeStepper
            label={t.sheet.wake}
            value={wakeTime}
            onShift={(m) => setWake(shiftClock(wakeTime, m))}
          />
        </View>
        <View className="gap-4">
          <Text className="font-display text-xl text-fg">
            {t.sheet.slept}
            {quality ? (
              <Text className="text-accent">
                {` ${t.sheet.qualities[quality - 1].toLowerCase()}`}
              </Text>
            ) : (
              "…"
            )}
          </Text>
          <View className="px-6 py-1">
            <FaceRow
              levels={[1, 3, 5]}
              labels={t.sheet.qualities}
              value={quality ? quality - 1 : null}
              onPick={(i) => setQuality(([1, 2, 3] as const)[i])}
              color={colors.accent}
            />
          </View>
        </View>
        <ChipGroup
          label={t.sheet.factors}
          multiple
          options={FACTORS.map((value) => ({
            value,
            label: labels[value],
            icon: FACTOR_ICONS[value],
          }))}
          value={factors}
          onChange={(next) =>
            setFactors(FACTORS.filter((f) => next.includes(f)))
          }
        />
      </ScrollView>
      {save.isError || remove.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
      <View className="gap-3">
        {night ? (
          <Button
            variant="ghost"
            label={t.sheet.delete}
            loading={remove.isPending}
            onPress={() => remove.mutate(day, { onSuccess: onClose })}
          />
        ) : null}
        <LiquidButton
          label={t.sheet.save}
          disabled={!possible}
          loading={save.isPending}
          onPress={() =>
            save.mutate(
              { day, bedTime, wakeTime, quality, factors },
              { onSuccess: onClose },
            )
          }
        />
      </View>
    </GlassSheet>
  );
}

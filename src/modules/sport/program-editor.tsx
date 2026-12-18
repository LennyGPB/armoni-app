import { useState } from "react";
import { Text, View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { rpcOk } from "@/lib/rpc";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { BubbleIcon } from "@/ui/bubble-icon";
import { BoltIcon, CheckIcon, DumbbellIcon } from "@/ui/icons";
import { ToneBlock } from "@/ui/tone-block";

import { useSportMutation, weekdayName, type ProgramPage } from "./model";

/** Modifier le programme en langage naturel, ou le régénérer (l'IA peut prendre ~40 s). */
export function ProgramChange() {
  const t = useSportT();
  const [text, setText] = useState("");
  const generate = useSportMutation((instruction: string | null) =>
    rpcOk("sport", "generatePlanAction", instruction),
  );

  function run(instruction: string | null) {
    generate.mutate(instruction, { onSuccess: () => setText("") });
  }

  if (generate.isPending)
    return (
      <View
        accessibilityLiveRegion="polite"
        className="flex-row items-center gap-5 rounded-4xl border border-fg/12 p-5"
      >
        <BubbleIcon tone="sport" icon={DumbbellIcon} size={72} lively />
        <Text className="flex-1 font-display text-lg text-soft">
          {t.program.working}
        </Text>
      </View>
    );

  return (
    <ToneBlock tone="entity" icon={BoltIcon} title={t.program.change}>
      <View className="gap-4">
        <Text className="text-sm text-muted">{t.program.changeHint}</Text>
        <BareInput
          placeholder={t.program.changePlaceholder}
          accessibilityLabel={t.program.change}
          value={text}
          onChangeText={setText}
          maxLength={300}
          multiline
        />
        {generate.isError ? (
          <Text
            accessibilityRole="alert"
            className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {t.program.failed}
          </Text>
        ) : null}
        <Button
          label={t.program.apply}
          disabled={!text.trim()}
          onPress={() => run(text.trim())}
        />
        <Button
          label={t.program.regenerate}
          variant="ghost"
          onPress={() => run(null)}
        />
      </View>
    </ToneBlock>
  );
}

const DURATIONS = [20, 30, 45, 60, 90] as const;

/** Préférences : jours, durée max, zones à ménager (texte libre, jamais un diagnostic). */
export function SportPreferences({
  settings,
}: {
  settings: ProgramPage["settings"];
}) {
  const t = useSportT();
  const { colors } = useTheme();
  const [days, setDays] = useState(settings.preferredDays.map(String));
  const [max, setMax] = useState(
    settings.maxMinutes ? String(settings.maxMinutes) : "none",
  );
  const [care, setCare] = useState(settings.careAreas ?? "");
  const [saved, setSaved] = useState(false);
  const save = useSportMutation(() =>
    rpcOk("sport", "updateSportSettings", {
      preferredDays: days.map(Number),
      maxMinutes: max === "none" ? null : Number(max),
      careAreas: care.trim() || null,
    }),
  );
  const touch = () => setSaved(false);

  return (
    <ToneBlock tone="sport" icon={DumbbellIcon} title={t.program.prefs}>
      <View className="gap-6">
        <Text className="text-sm text-muted">{t.program.prefsHint}</Text>
        <View className="gap-3">
          <Text className="text-sm font-semibold text-soft">
            {t.program.days}
          </Text>
          <ChipGroup
            multiple
            options={[1, 2, 3, 4, 5, 6, 7].map((day) => ({
              value: String(day),
              label: weekdayName(day, "short"),
            }))}
            value={days}
            onChange={(next) => {
              setDays(next);
              touch();
            }}
          />
        </View>
        <View className="gap-3">
          <Text className="text-sm font-semibold text-soft">
            {t.program.maxMinutes}
          </Text>
          <ChipGroup
            linked
            options={[
              { value: "none", label: t.program.noLimit },
              ...DURATIONS.map((minutes) => ({
                value: String(minutes),
                label: `${minutes} min`,
              })),
            ]}
            value={[max]}
            onChange={(next) => {
              if (next[0]) setMax(next[0]);
              touch();
            }}
          />
        </View>
        <View className="gap-2">
          <Text className="text-sm font-semibold text-soft">
            {t.program.care}
          </Text>
          <BareInput
            placeholder={t.program.carePlaceholder}
            accessibilityLabel={t.program.care}
            value={care}
            maxLength={200}
            onChangeText={(text) => {
              setCare(text);
              touch();
            }}
          />
          <Text className="text-xs text-muted">{t.program.careHint}</Text>
        </View>
        <View className="flex-row items-center gap-3">
          <Button
            label={t.program.save}
            loading={save.isPending}
            onPress={() =>
              save.mutate(undefined, { onSuccess: () => setSaved(true) })
            }
          />
          {saved ? (
            <View
              accessibilityLiveRegion="polite"
              className="flex-row items-center gap-1.5"
            >
              <CheckIcon size={16} color={colors.accent} />
              <Text className="text-sm text-accent">{t.program.saved}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </ToneBlock>
  );
}

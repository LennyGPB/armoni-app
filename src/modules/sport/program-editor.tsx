import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { rpcOk } from "@/lib/rpc";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";

import { useSportMutation, weekdayName, type ProgramPage } from "./model";

/** Modifier le programme en une phrase, ou tout refaire. La page montre l'attente. */
export function ChangeSheet({
  onClose,
  onRun,
}: {
  onClose: () => void;
  /** null : tout refaire. */
  onRun: (instruction: string | null) => void;
}) {
  const t = useSportT();
  const own = useSportSessionT();
  const [text, setText] = useState("");
  return (
    <GlassSheet open onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-display text-2xl text-fg">{own.change}</Text>
        <BareInput
          placeholder={t.program.changePlaceholder}
          accessibilityLabel={own.change}
          value={text}
          onChangeText={setText}
          maxLength={300}
        />
        <ChipGroup
          options={own.changeIdeas.map((idea) => ({
            value: idea,
            label: idea,
          }))}
          value={own.changeIdeas.filter((idea) => idea === text)}
          onChange={([idea]) => setText(idea ?? "")}
        />
      </ScrollView>
      <View className="gap-1">
        <Button
          label={t.program.apply}
          disabled={!text.trim()}
          onPress={() => onRun(text.trim())}
        />
        <Button label={own.redo} variant="ghost" onPress={() => onRun(null)} />
      </View>
    </GlassSheet>
  );
}

const DURATIONS = [20, 30, 45, 60, 90] as const;

/** Préférences : jours, durée max, zones à ménager (texte libre, jamais un diagnostic). */
export function PreferencesSheet({
  settings,
  onClose,
}: {
  onClose: () => void;
  settings: ProgramPage["settings"];
}) {
  const t = useSportT();
  const own = useSportSessionT();
  const [days, setDays] = useState(settings.preferredDays.map(String));
  const [max, setMax] = useState(
    settings.maxMinutes ? String(settings.maxMinutes) : "none",
  );
  const [care, setCare] = useState(settings.careAreas ?? "");
  const save = useSportMutation(() =>
    rpcOk("sport", "updateSportSettings", {
      preferredDays: days.map(Number),
      maxMinutes: max === "none" ? null : Number(max),
      careAreas: care.trim() || null,
    }),
  );

  return (
    <GlassSheet open onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-6 pb-2"
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 560 }}
      >
        <View className="gap-1">
          <Text className="font-display text-2xl text-fg">{own.prefs}</Text>
          <Text className="text-sm text-muted">{t.program.prefsHint}</Text>
        </View>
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
            }}
          />
          <Text className="text-xs text-muted">{t.program.careHint}</Text>
        </View>
        {save.isError ? (
          <Text
            accessibilityRole="alert"
            className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {own.error}
          </Text>
        ) : null}
      </ScrollView>
      <Button
        label={t.program.save}
        loading={save.isPending}
        onPress={() => save.mutate(undefined, { onSuccess: onClose })}
      />
    </GlassSheet>
  );
}

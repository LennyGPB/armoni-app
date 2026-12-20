import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { api } from "@/lib/api";
import type { Recipe } from "@/modules/food/model";
import { RecipeBlocks } from "@/modules/food/recipe-parts";
import { useOnboardingT } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ChipGroup, type ChipOption } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { ArrowLeftIcon, ArrowRightIcon } from "@/ui/icons";
import { TextField } from "@/ui/text-field";

import {
  FIELDS,
  formatLocalDay,
  fromInputValue,
  shiftLocalDay,
  todayLocal,
  toInputValue,
  useDumpT,
  icu,
  type CheckResult,
  type DumpAction,
  type FieldDef,
  type OptionSet,
} from "./model";

/**
 * Correction d'une action : les champs de l'outil dans une feuille en verre.
 * « OK » fait revalider l'action par le serveur, qui renvoie le nouveau résumé.
 */
export function EditSheet({
  action,
  onClose,
  onSave,
}: {
  action: DumpAction | null;
  onClose: () => void;
  onSave: (action: DumpAction) => void;
}) {
  return (
    <GlassSheet open={action !== null} onClose={onClose}>
      {action ? (
        <EditForm key={action.id} action={action} onSave={onSave} />
      ) : null}
    </GlassSheet>
  );
}

function EditForm({
  action,
  onSave,
}: {
  action: DumpAction;
  onSave: (action: DumpAction) => void;
}) {
  const t = useDumpT();
  const { height } = useWindowDimensions();
  const [args, setArgs] = useState(action.args);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [people, setPeople] = useState(Number(args.servings) || 1);

  const check = useMutation({
    mutationFn: (draft: DumpAction) =>
      api<CheckResult>("/dump/check", {
        method: "POST",
        body: { action: draft },
      }),
    onSuccess: (result) => {
      if (result.ok) onSave(result.action);
      else setInvalid(result.fields.length > 0 ? result.fields : ["_"]);
    },
  });

  const set = (patch: Record<string, unknown>) => {
    setArgs((current) => ({ ...current, ...patch }));
    setInvalid((keys) => keys.filter((key) => !(key in patch)));
  };

  const fields =
    action.tool === "suggestProfileUpdate" ? [] : FIELDS[action.tool];

  return (
    <>
      <Text className="font-display text-2xl text-fg">
        {t.tools[action.tool]}
      </Text>
      <ScrollView
        style={{ maxHeight: height * 0.55 }}
        contentContainerClassName="gap-5"
        keyboardShouldPersistTaps="handled"
      >
        {action.tool === "suggestProfileUpdate" ? (
          <SuggestionValue
            args={args}
            invalid={invalid.length > 0}
            onChange={set}
          />
        ) : (
          fields.map((field) => (
            <Field
              key={field.key}
              field={field}
              args={args}
              invalid={invalid.includes(field.key)}
              onChange={set}
            />
          ))
        )}
        {action.tool === "saveRecipe" ? (
          <RecipeBlocks
            recipe={args as unknown as Recipe}
            people={people}
            onPeople={setPeople}
          />
        ) : null}
      </ScrollView>
      {invalid.includes("_") ? (
        <Text className="text-sm text-danger">{t.errors.invalid_actions}</Text>
      ) : null}
      {check.isError ? (
        <Text className="text-sm text-danger">{t.errors.unknown}</Text>
      ) : null}
      <Button
        label="OK"
        loading={check.isPending}
        onPress={() => check.mutate({ ...action, args })}
      />
    </>
  );
}

function Field({
  field,
  args,
  invalid,
  onChange,
}: {
  field: FieldDef;
  args: Record<string, unknown>;
  invalid: boolean;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const t = useDumpT();
  const label =
    t.fields[field.labelKey ?? (field.key as keyof typeof t.fields)] ??
    field.key;
  const error = invalid ? t.fieldInvalid : null;
  const value = args[field.key];
  const update = (raw: string) =>
    onChange({ [field.key]: fromInputValue(raw, field) });

  switch (field.kind) {
    case "select":
      return (
        <View className="gap-1.5">
          <Text className="font-medium text-sm text-soft">{label}</Text>
          <ChipGroup
            options={optionsFor(t, field.options!)}
            value={typeof value === "string" ? [value] : []}
            onChange={(next) => {
              const picked = next.find((v) => v !== value) ?? null;
              // Choix obligatoire : on ne peut pas tout désélectionner.
              if (picked === null && !field.nullable) return;
              onChange({ [field.key]: picked });
            }}
          />
          {error ? <Text className="text-sm text-danger">{error}</Text> : null}
        </View>
      );
    case "scale":
    case "multi": {
      const multi = field.kind === "multi";
      const picked = multi
        ? Array.isArray(value)
          ? value.map(String)
          : []
        : typeof value === "number"
          ? [String(value)]
          : [];
      return (
        <View className="gap-1.5">
          <Text className="font-medium text-sm text-soft">{label}</Text>
          <ChipGroup
            multiple={multi}
            options={optionsFor(t, field.options!)}
            value={picked}
            onChange={(next) => {
              if (multi) return onChange({ [field.key]: next });
              const one = next.find((v) => v !== picked[0]);
              if (one) onChange({ [field.key]: Number(one) });
              else if (field.nullable) onChange({ [field.key]: null });
            }}
          />
          {error ? <Text className="text-sm text-danger">{error}</Text> : null}
        </View>
      );
    }
    case "date":
      return (
        <DateStepper
          label={label}
          value={typeof value === "string" ? value : null}
          nullable={Boolean(field.nullable)}
          error={error}
          onChange={(day) => onChange({ [field.key]: day })}
        />
      );
    case "habit":
      return (
        <HabitField
          args={args}
          label={label}
          error={error}
          onChange={onChange}
        />
      );
    default:
      return (
        <TextField
          label={label}
          error={error}
          defaultValue={toInputValue(value, field.kind)}
          onChangeText={update}
          multiline={field.kind === "textarea"}
          style={
            field.kind === "textarea"
              ? { height: 96, paddingTop: 14 }
              : undefined
          }
          keyboardType={
            field.kind === "number"
              ? "decimal-pad"
              : field.kind === "time"
                ? "numbers-and-punctuation"
                : "default"
          }
          placeholder={field.kind === "time" ? "18:30" : undefined}
          autoCapitalize={field.key === "currency" ? "characters" : "sentences"}
        />
      );
  }
}

function optionsFor(
  t: ReturnType<typeof useDumpT>,
  set: OptionSet,
): ChipOption[] {
  const labels = t[set] as Record<string, string>;
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

/** Date : un jour à la fois (‹ mardi 15 décembre ›), plus simple qu'un calendrier. */
function DateStepper({
  label,
  value,
  nullable,
  error,
  onChange,
}: {
  label: string;
  value: string | null;
  nullable: boolean;
  error: string | null;
  onChange: (day: string | null) => void;
}) {
  const t = useDumpT();
  const { colors } = useTheme();
  const day = value ?? todayLocal();
  return (
    <View className="gap-1.5">
      <Text className="font-medium text-sm text-soft">{label}</Text>
      <View
        className={`h-14 flex-row items-center rounded-2xl border ${
          error ? "border-danger" : "border-fg/12"
        }`}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="−1"
          onPress={() => onChange(shiftLocalDay(day, -1))}
          className="h-full justify-center px-4"
        >
          <ArrowLeftIcon size={18} color={colors.soft} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            onChange(value === null ? todayLocal() : nullable ? null : value)
          }
          className="flex-1 items-center"
        >
          <Text
            className={`font-medium text-base ${value ? "text-fg" : "text-muted"}`}
          >
            {value ? formatLocalDay(value) : t.fields.none}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="+1"
          onPress={() => onChange(shiftLocalDay(day, 1))}
          className="h-full justify-center px-4"
        >
          <ArrowRightIcon size={18} color={colors.soft} />
        </Pressable>
      </View>
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}

const NEW_HABIT = "__new__";

/** Habitude d'une coche : choisie parmi celles retrouvées, ou créée si aucune ne correspond. */
function HabitField({
  args,
  label,
  error,
  onChange,
}: {
  args: Record<string, unknown>;
  label: string;
  error: string | null;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const t = useDumpT();
  const habit = typeof args.habit === "string" ? args.habit : "";
  const candidates = Array.isArray(args.candidates)
    ? args.candidates.filter(
        (c): c is { id: string; name: string } =>
          typeof c === "object" && c !== null && "id" in c && "name" in c,
      )
    : [];
  if (candidates.length === 0) {
    return (
      <View className="gap-1.5">
        <TextField
          label={label}
          error={error}
          defaultValue={habit}
          onChangeText={(text) =>
            onChange({ habit: text, habitId: null, create: true })
          }
        />
        {args.create === true ? (
          <Text className="text-xs text-muted">{t.habitWillBeCreated}</Text>
        ) : null}
      </View>
    );
  }
  const value = typeof args.habitId === "string" ? args.habitId : NEW_HABIT;
  return (
    <View className="gap-1.5">
      <Text className="font-medium text-sm text-soft">{t.habitChoose}</Text>
      <ChipGroup
        options={[
          ...candidates.map((c) => ({ value: c.id, label: c.name })),
          {
            value: NEW_HABIT,
            label: icu(t.habitCreateOption, { name: habit }),
          },
        ]}
        value={[value]}
        onChange={(next) => {
          const id = next.find((v) => v !== value);
          if (!id) return;
          const picked = candidates.find((c) => c.id === id);
          onChange(
            picked
              ? { habitId: picked.id, habit: picked.name, create: false }
              : { habitId: null, create: true },
          );
        }}
      />
    </View>
  );
}

/** Suggestion de profil : seule la valeur se corrige. */
function SuggestionValue({
  args,
  invalid,
  onChange,
}: {
  args: Record<string, unknown>;
  invalid: boolean;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const t = useDumpT();
  const options = useOnboardingT().options;
  const field = args.field as keyof typeof t.profileFields;
  const value = typeof args.value === "string" ? args.value : "";
  const choices =
    field === "chronotype"
      ? options.chronotype
      : field === "dailyTime"
        ? options.dailyTime
        : null;
  if (choices) {
    return (
      <View className="gap-1.5">
        <Text className="font-medium text-sm text-soft">
          {t.profileFields[field]}
        </Text>
        <ChipGroup
          options={Object.entries(choices).map(([key, label]) => ({
            value: key,
            label,
          }))}
          value={[value]}
          onChange={(next) => {
            const picked = next.find((v) => v !== value);
            if (picked) onChange({ value: picked });
          }}
        />
      </View>
    );
  }
  return (
    <TextField
      label={t.profileFields[field]}
      error={invalid ? t.fieldInvalid : null}
      defaultValue={value}
      onChangeText={(text) => onChange({ value: text })}
    />
  );
}

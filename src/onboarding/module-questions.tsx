import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { api } from "@/lib/api";
import { useTheme } from "@/theme/theme";
import { BigChoice } from "@/ui/big-choice";
import { BareInput, ChipGroup } from "@/ui/chips";
import { CloseIcon, ListIcon, PlusIcon } from "@/ui/icons";
import { LiquidGauge } from "@/ui/liquid-gauge";
import { Skeleton } from "@/ui/skeleton";

import { choiceIcon } from "./choice-icons";
import {
  format,
  lookup,
  MODULES,
  screenQuestions,
  useOnboardingT,
  type Book,
  type ModuleAnswers,
  type ModuleKey,
  type ModuleQuestion,
  type SavingsGoal,
} from "./model";

/** Questions d'un écran de module, générées depuis le registre. */
export function ModuleQuestions({
  moduleKey,
  screen,
  answers,
  onChange,
}: {
  moduleKey: ModuleKey;
  screen: number;
  answers: ModuleAnswers;
  onChange: (answers: ModuleAnswers) => void;
}) {
  const currency =
    typeof answers.currency === "string" ? answers.currency : "EUR";
  return (
    <View className="gap-10">
      {screenQuestions(moduleKey, screen).map((question) => (
        <QuestionField
          key={question.id}
          moduleKey={moduleKey}
          question={question}
          currency={currency}
          value={answers[question.id]}
          onChange={(value) => onChange({ ...answers, [question.id]: value })}
        />
      ))}
    </View>
  );
}

/** Questions de quantité (choix unique ordonné), par `MODULE.question`. */
const SCALES = new Set([
  "READING.pace",
  "FOOD.cookingLevel",
  "FOOD.maxTime",
  "TRAVEL.budget",
  "TRAVEL.frequency",
  "SPORT.level",
  "COUPLE.outingBudget",
]);
/** Options rangées de la plus grande à la plus petite dans le registre. */
const REVERSED = new Set(["READING.pace"]);
const BIG = new Set(["READING.format", "SPORT.equipment"]);

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

const asStrings = (value: unknown): string[] =>
  typeof value === "string" && value
    ? [value]
    : Array.isArray(value)
      ? value.filter((v): v is string => typeof v === "string")
      : [];

function QuestionField({
  moduleKey,
  question,
  currency,
  value,
  onChange,
}: {
  moduleKey: ModuleKey;
  question: ModuleQuestion;
  currency: string;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const t = useOnboardingT();
  const text = (key: string) =>
    lookup(t.registry, `${moduleKey}.questions.${question.id}.${key}`);
  const label = text("label") ?? question.id;
  const hint = text("hint");
  const { colors } = useTheme();
  const tone = colors[MODULES[moduleKey].tone];
  const id = `${moduleKey}.${question.id}`;

  // Une quantité : la jauge liquide.
  if (question.kind === "number" || SCALES.has(id)) {
    const unit = text("unit");
    const steps =
      question.kind === "number"
        ? range(Math.max(1, question.min), question.max).map((n) => ({
            value: String(n),
            // « 1 séance », « 4 séances ».
            label: [n, n === 1 ? unit?.replace(/s$/, "") : unit]
              .filter(Boolean)
              .join(" "),
          }))
        : question.kind === "single"
          ? question.options.map((option) => ({
              value: option,
              label: text(`options.${option}`) ?? option,
            }))
          : [];
    return (
      <LiquidGauge
        label={label}
        hint={hint}
        color={tone}
        // De la plus petite à la plus grande (certaines sont rangées à l'envers).
        options={REVERSED.has(id) ? steps.reverse() : steps}
        value={
          value === undefined || value === null ? undefined : String(value)
        }
        onChange={(next) =>
          onChange(
            question.kind === "number" && next !== undefined
              ? Number(next)
              : next,
          )
        }
      />
    );
  }

  // Deux ou trois réponses illustrées : les grandes bulles.
  if (
    BIG.has(id) &&
    (question.kind === "single" || question.kind === "multi")
  ) {
    return (
      <BigChoice
        label={label}
        hint={hint}
        color={tone}
        options={question.options.map((option) => ({
          value: option,
          label: text(`options.${option}`) ?? option,
          icon: choiceIcon(moduleKey, question.id, option) ?? ListIcon,
        }))}
        value={asStrings(value)}
        multiple={question.kind === "multi"}
        onChange={(next) =>
          onChange(question.kind === "single" ? next[0] : next)
        }
      />
    );
  }

  if (question.kind === "single" || question.kind === "multi") {
    return (
      <ChipGroup
        color={tone}
        label={label}
        hint={hint}
        options={question.options.map((option) => ({
          value: option,
          label: text(`options.${option}`) ?? option,
          icon: choiceIcon(moduleKey, question.id, option),
        }))}
        value={asStrings(value)}
        multiple={question.kind === "multi"}
        max={question.kind === "multi" ? question.max : undefined}
        other={
          question.allowOther
            ? { label: t.common.other, placeholder: t.common.otherPlaceholder }
            : undefined
        }
        onChange={(next) =>
          onChange(question.kind === "single" ? next[0] : next)
        }
      />
    );
  }

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="font-display text-xl text-fg">{label}</Text>
        {hint ? <Text className="text-sm text-muted">{hint}</Text> : null}
      </View>
      {question.kind === "text" ? (
        <BareInput
          accessibilityLabel={label}
          placeholder={text("placeholder")}
          defaultValue={typeof value === "string" ? value : ""}
          maxLength={question.maxLength}
          onChangeText={onChange}
        />
      ) : null}
      {question.kind === "books" ? (
        <BooksInput
          placeholder={text("placeholder")}
          value={Array.isArray(value) ? (value as Book[]) : []}
          maxItems={question.maxItems}
          onChange={onChange}
        />
      ) : null}
      {question.kind === "goal" ? (
        <SavingsGoalField
          value={value as SavingsGoal | undefined}
          currency={currency}
          onChange={onChange}
        />
      ) : null}
    </View>
  );
}

// ─── Livres ──────────────────────────────────────────────────

type Suggestion = {
  key: string;
  title: string;
  author: string | null;
  cover: string | null;
};

/** Valeur qui suit `value` après une pause de frappe. */
function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** Champ de recherche avec autocomplétion du catalogue (serveur), puis l'étagère des livres choisis. */
function BooksInput({
  placeholder,
  value,
  maxItems,
  onChange,
}: {
  placeholder?: string;
  value: Book[];
  maxItems: number;
  onChange: (value: Book[]) => void;
}) {
  const t = useOnboardingT();
  const { colors } = useTheme();
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim(), 350);
  const full = value.length >= maxItems;
  const { data, isFetching } = useQuery({
    queryKey: ["books", q],
    queryFn: () =>
      api<Suggestion[]>(`/books/search?q=${encodeURIComponent(q)}`),
    enabled: q.length >= 3 && !full,
    staleTime: 5 * 60_000,
  });
  const waiting =
    query.trim().length >= 3 && (q !== query.trim() || isFetching);

  function add(book: Book) {
    if (full || value.some((b) => b.title === book.title)) return;
    void Haptics.selectionAsync();
    onChange([...value, book]);
    setQuery("");
  }

  return (
    <View className="gap-5">
      {!full ? (
        <View className="gap-3">
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={placeholder}
            placeholderTextColor={colors.muted}
            selectionColor={colors.accent}
            maxLength={120}
            returnKeyType="done"
            onSubmitEditing={() => {
              const title = query.trim();
              if (title)
                add({ title: title.slice(0, 160), author: null, cover: null });
            }}
            className="border-b-2 border-fg/12 pb-2 font-sans text-xl text-fg"
          />
          {waiting ? (
            <View className="gap-2">
              {[0, 1, 2].map((i) => (
                <View key={i} className="flex-row items-center gap-3">
                  <Skeleton width={34} height={50} radius={6} />
                  <View className="flex-1 gap-2">
                    <Skeleton width="70%" height={14} />
                    <Skeleton width="40%" height={12} />
                  </View>
                </View>
              ))}
            </View>
          ) : query.trim().length >= 3 && data?.length ? (
            <Animated.View entering={FadeIn.duration(180)} className="gap-1">
              {data.map((s) => (
                <Pressable
                  key={s.key}
                  accessibilityRole="button"
                  onPress={() =>
                    add({ title: s.title, author: s.author, cover: s.cover })
                  }
                  className="flex-row items-center gap-3 rounded-2xl px-1 py-2 active:bg-fg/5"
                >
                  <Cover uri={s.cover} title={s.title} />
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      className="font-medium text-base text-fg"
                    >
                      {s.title}
                    </Text>
                    {s.author ? (
                      <Text numberOfLines={1} className="text-sm text-muted">
                        {s.author}
                      </Text>
                    ) : null}
                  </View>
                  <PlusIcon size={18} color={colors.muted} />
                </Pressable>
              ))}
            </Animated.View>
          ) : null}
        </View>
      ) : null}

      {/* L'étagère : un emplacement par livre attendu. */}
      <View className="flex-row gap-3">
        {Array.from({ length: maxItems }, (_, i) => {
          const book = value[i];
          return book ? (
            <Animated.View
              key={book.title}
              entering={FadeInDown.springify().damping(16)}
              className="w-24 gap-1.5"
            >
              <View>
                <Cover uri={book.cover} title={book.title} large />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={format(t.common.booksRemove, {
                    title: book.title,
                  })}
                  onPress={() => onChange(value.filter((b) => b !== book))}
                  hitSlop={8}
                  className="absolute -right-2 -top-2 h-7 w-7 items-center justify-center rounded-full bg-fg"
                >
                  <CloseIcon size={14} color={colors.bg} strokeWidth={2.4} />
                </Pressable>
              </View>
              <Text numberOfLines={2} className="text-xs text-soft">
                {book.title}
              </Text>
            </Animated.View>
          ) : (
            <View
              key={`slot-${i}`}
              className="h-36 w-24 rounded-xl border border-dashed border-fg/15"
            />
          );
        })}
      </View>
    </View>
  );
}

function Cover({
  uri,
  title,
  large = false,
}: {
  uri: string | null;
  title: string;
  large?: boolean;
}) {
  const size = large ? { width: 96, height: 144 } : { width: 34, height: 50 };
  return uri ? (
    <Image
      source={{ uri }}
      style={[size, { borderRadius: large ? 12 : 6 }]}
      contentFit="cover"
      transition={200}
    />
  ) : (
    <View
      style={[size, { borderRadius: large ? 12 : 6 }]}
      className="items-center justify-center bg-read/20 p-1"
    >
      <Text
        numberOfLines={3}
        className="text-center font-display text-[10px] text-read"
      >
        {title}
      </Text>
    </View>
  );
}

// ─── Objectif d'épargne ──────────────────────────────────────

const DEADLINES = [3, 6, 12, 24] as const;

function monthsFromNow(months: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function SavingsGoalField({
  value,
  currency,
  onChange,
}: {
  value: SavingsGoal | undefined;
  currency: string;
  onChange: (value: SavingsGoal | undefined) => void;
}) {
  const t = useOnboardingT();
  const { colors } = useTheme();
  const goal: SavingsGoal = value ?? { name: "", amount: null, deadline: null };
  // Les échéances proposées sont calculées une fois (stables pendant l'écran).
  const [options] = useState(() =>
    DEADLINES.map((months) => ({
      value: monthsFromNow(months),
      label: lookup(t.common, `goalIn${months}`) ?? `${months}`,
    })),
  );

  function update(patch: Partial<SavingsGoal>) {
    const next = { ...goal, ...patch };
    // Objectif vide = pas d'objectif.
    onChange(next.name || next.amount || next.deadline ? next : undefined);
  }

  return (
    <View className="gap-8">
      <View className="gap-1">
        <Text className="font-medium text-sm text-soft">
          {t.common.goalName}
        </Text>
        <BareInput
          placeholder={t.common.goalNamePlaceholder}
          defaultValue={goal.name}
          maxLength={60}
          onChangeText={(name) => update({ name })}
        />
      </View>
      <View className="gap-1">
        <Text className="font-medium text-sm text-soft">
          {t.common.goalAmount}
        </Text>
        <View className="flex-row items-end gap-2">
          <TextInput
            defaultValue={goal.amount ? String(goal.amount) : ""}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.muted}
            selectionColor={colors.accent}
            maxLength={12}
            onChangeText={(raw) => {
              const amount = Number(raw.replace(",", "."));
              update({
                amount:
                  Number.isFinite(amount) && amount > 0
                    ? Math.min(amount, 1e9)
                    : null,
              });
            }}
            className="flex-1 border-b-2 border-fg/12 pb-2 font-display text-3xl text-fg"
          />
          <Text className="pb-3 font-medium text-lg text-muted">
            {currency}
          </Text>
        </View>
      </View>
      <ChipGroup
        label={t.common.goalDeadline}
        options={options}
        value={goal.deadline ? [goal.deadline] : []}
        onChange={(next) => update({ deadline: next[0] ?? null })}
      />
    </View>
  );
}

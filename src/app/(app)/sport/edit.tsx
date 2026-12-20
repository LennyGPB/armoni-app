import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { rpcOk } from "@/lib/rpc";
import { ExerciseSheet } from "@/modules/sport/exercise-sheet";
import {
  fmt,
  target,
  useProgram,
  useSportMutation,
  weekdayName,
  type ExerciseInput,
  type PlanSession,
} from "@/modules/sport/model";
import { useTheme } from "@/theme/theme";
import { AddRow, RemoveButton } from "@/ui/add-row";
import { BareInput, ChipGroup } from "@/ui/chips";
import { DumbbellIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { LoadError } from "@/ui/load-error";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

const DAYS = [1, 2, 3, 4, 5, 6, 7];
const MAX_EXERCISES = 10;

/** Créer sa séance, ou en modifier une (`?id=`), proposée ou non ; `?day=` : jour choisi d'avance. */
export default function EditSessionScreen() {
  const t = useSportSessionT();
  const sport = useSportT();
  const { id, day } = useLocalSearchParams<{
    id?: string;
    day?: string;
  }>();
  const { data, isPending, refetch } = useProgram();
  const sessions = data?.plan?.sessions ?? [];
  const session = id ? sessions.find((s) => s.id === id) : undefined;

  if (!data)
    return (
      <Page title={id ? t.edit : t.create} backLabel={sport.program.back}>
        {isPending ? (
          <SkeletonCard lines={4} />
        ) : (
          <LoadError onRetry={() => void refetch()} />
        )}
      </Page>
    );
  // `key` : le formulaire part des valeurs de la séance demandée.
  return (
    <Editor
      key={session?.id ?? "new"}
      session={session}
      sessions={sessions}
      onDay={DAYS.find((d) => String(d) === day)}
    />
  );
}

/** Aujourd'hui s'il est libre, sinon le prochain jour libre de la semaine type. */
function firstFreeDay(sessions: PlanSession[]): number {
  const today = new Date().getDay() || 7;
  const order = DAYS.map((_, i) => ((today - 1 + i) % 7) + 1);
  return order.find((d) => !sessions.some((s) => s.day === d)) ?? today;
}

function Editor({
  session,
  sessions,
  onDay,
}: {
  session?: PlanSession;
  sessions: PlanSession[];
  /** Jour touché dans la semaine (création). */
  onDay?: number;
}) {
  const t = useSportSessionT();
  const sport = useSportT();
  const { colors } = useTheme();
  const [title, setTitle] = useState(session?.title ?? "");
  const [day, setDay] = useState(
    () => session?.day ?? onDay ?? firstFreeDay(sessions),
  );
  const [exercises, setExercises] = useState<ExerciseInput[]>(
    session?.exercises ?? [],
  );
  /** Exercice ouvert dans la feuille : son rang, ou « new ». */
  const [open, setOpen] = useState<number | "new" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const save = useSportMutation(() =>
    rpcOk(
      "sport",
      "saveSessionAction",
      { title: title.trim(), day, exercises },
      session?.id ?? null,
    ),
  );
  const remove = useSportMutation(() =>
    rpcOk("sport", "deleteSessionAction", session?.id),
  );
  const replaced = sessions.find((s) => s.day === day && s.id !== session?.id);
  const busy = save.isPending || remove.isPending;

  return (
    <Page
      title={session ? t.edit : t.create}
      backLabel={sport.program.back}
      footer={
        <LiquidButton
          label={t.save}
          loading={save.isPending}
          disabled={!title.trim() || exercises.length === 0 || busy}
          onPress={() =>
            save.mutate(undefined, { onSuccess: () => router.back() })
          }
        />
      }
    >
      <BareInput
        accessibilityLabel={t.name}
        placeholder={t.namePlaceholder}
        value={title}
        onChangeText={setTitle}
        maxLength={60}
      />

      <View className="gap-3">
        <Text className="text-sm font-semibold text-soft">{t.day}</Text>
        <ChipGroup
          linked
          options={DAYS.map((d) => ({
            value: String(d),
            label: weekdayName(d, "short"),
          }))}
          value={[String(day)]}
          onChange={([next]) => next && setDay(Number(next))}
        />
        {replaced ? (
          <Text accessibilityLiveRegion="polite" className="text-sm text-muted">
            {fmt(t.replaces, { name: replaced.title })}
          </Text>
        ) : null}
      </View>

      <ToneBlock tone="sport" icon={DumbbellIcon} title={t.exercises}>
        {exercises.length > 0 ? (
          <ThreadList
            color={colors.sport}
            items={exercises.map((exercise, i) => ({
              key: `${i}-${exercise.name}`,
              accessibilityLabel: fmt(t.editLabel, { name: exercise.name }),
              onPress: () => setOpen(i),
              content: (
                <View className="flex-row items-baseline justify-between gap-3">
                  <Text className="flex-1 font-medium text-base text-fg">
                    {exercise.name}
                  </Text>
                  <Text className="font-display text-sm text-sport">
                    {target(exercise)}
                  </Text>
                </View>
              ),
              aside: (
                <RemoveButton
                  label={fmt(t.remove, { name: exercise.name })}
                  onPress={() =>
                    setExercises((list) => list.filter((_, j) => j !== i))
                  }
                />
              ),
            }))}
          />
        ) : null}
        {exercises.length < MAX_EXERCISES ? (
          <AddRow label={t.addExercise} onPress={() => setOpen("new")} />
        ) : null}
      </ToneBlock>

      {save.isError || remove.isError ? (
        <Text
          accessibilityRole="alert"
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {t.error}
        </Text>
      ) : null}

      {session ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          hitSlop={8}
          onPress={() =>
            confirm
              ? remove.mutate(undefined, { onSuccess: () => router.back() })
              : setConfirm(true)
          }
          className="self-center px-4 py-2 active:opacity-60"
        >
          <Text
            className={`text-sm font-semibold ${confirm ? "text-danger" : "text-muted"}`}
          >
            {confirm ? t.deleteConfirm : t.delete}
          </Text>
        </Pressable>
      ) : null}

      {open !== null ? (
        <ExerciseSheet
          initial={open === "new" ? undefined : exercises[open]}
          onClose={() => setOpen(null)}
          onSave={(exercise) => {
            setExercises((list) =>
              open === "new"
                ? [...list, exercise]
                : list.map((e, i) => (i === open ? exercise : e)),
            );
            setOpen(null);
          }}
        />
      ) : null}
    </Page>
  );
}

import { router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useRoutinesT } from "@/i18n/routines-messages";
import { useSportT } from "@/i18n/sport-messages";
import { ExerciseList } from "@/modules/sport/exercise-list";
import { fmt, useProgram, useSport } from "@/modules/sport/model";
import { SessionDone } from "@/modules/sport/session-done";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { DumbbellIcon } from "@/ui/icons";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Programme de la séance du jour, ou d'une autre (`?id=`) : à lire, puis à cocher. */
export default function SessionScreen() {
  const t = useSportT();
  const moments = useRoutinesT().moments;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const today = useSport();
  const program = useProgram();
  const doneToday = today.data?.doneToday ?? null;
  const planned = today.data?.session ?? null;
  const wanted = id ?? doneToday?.id ?? planned?.id;
  // Celle du jour d'abord : ses objectifs sont ajustés (progression, version allégée).
  const session =
    [planned, doneToday, ...(program.data?.plan?.sessions ?? [])].find(
      (s) => s !== null && s.id === wanted,
    ) ?? null;

  if (session)
    return (
      <Page
        title={session.title}
        backLabel={t.history.back}
        footer={
          <SessionDone id={session.id} done={doneToday?.id === session.id} />
        }
      >
        <Animated.View entering={FadeInDown.duration(300)} className="gap-4">
          <Text className="px-1 text-base text-soft">
            {[
              session.moment ? moments[session.moment] : null,
              fmt(t.today.minutes, { count: session.durationMin }),
              fmt(t.today.exercises, { count: session.exercises.length }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </Text>
          {planned?.id === session.id && planned.light ? (
            <Text className="rounded-2xl bg-accent/10 px-4 py-3 text-sm text-soft">
              {planned.lightFor === "sleep"
                ? t.today.lightSleep
                : t.today.light}
            </Text>
          ) : null}
          <ToneBlock
            tone="sport"
            icon={DumbbellIcon}
            title={session.focus || t.program.title}
          >
            <ExerciseList exercises={session.exercises} />
          </ToneBlock>
        </Animated.View>
      </Page>
    );

  if (today.isPending || program.isPending)
    return (
      <Page backLabel={t.history.back}>
        <SkeletonCard lines={5} />
      </Page>
    );

  if (!today.data || !program.data)
    return (
      <Page backLabel={t.history.back}>
        <LoadError
          onRetry={() => {
            void today.refetch();
            void program.refetch();
          }}
        />
      </Page>
    );

  return (
    <Page backLabel={t.history.back}>
      <Hero tone="sport" icon={DumbbellIcon} title={t.session.noSession}>
        <Button
          label={t.session.back}
          variant="secondary"
          onPress={() => router.back()}
        />
      </Hero>
    </Page>
  );
}

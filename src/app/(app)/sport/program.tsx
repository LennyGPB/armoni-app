import { router, type Href } from "expo-router";
import { Text } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { fmt, useProgram } from "@/modules/sport/model";
import { PlanStarter } from "@/modules/sport/plan-starter";
import {
  ProgramChange,
  SportPreferences,
} from "@/modules/sport/program-editor";
import { SessionSlider } from "@/modules/sport/session-slider";
import { AddRow } from "@/ui/add-row";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

/** Programme : la semaine type, sa modification en langage naturel, les préférences. */
export default function ProgramScreen() {
  const t = useSportT();
  const own = useSportSessionT();
  const { data, isPending, isError, refetch, isRefetching } = useProgram();
  const plan = data?.plan;

  return (
    <Page
      title={t.program.title}
      backLabel={t.program.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {isPending ? (
        <>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </>
      ) : isError || !data ? (
        <Text className="text-base text-muted">{t.program.failed}</Text>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          {plan ? (
            <>
              <Text className="-mt-6 text-sm text-muted">
                {fmt(t.program.since, {
                  date: new Intl.DateTimeFormat(deviceLocale, {
                    day: "numeric",
                    month: "long",
                  }).format(new Date(plan.createdAt)),
                })}
              </Text>
              {plan.note ? (
                <Text className="rounded-3xl border border-fg/12 px-5 py-4 text-sm leading-6 text-soft">
                  {plan.note}
                </Text>
              ) : null}
              {plan.instruction ? (
                <Text className="text-sm text-muted">
                  {fmt(t.program.asked, { text: plan.instruction })}
                </Text>
              ) : null}
              <SessionSlider sessions={plan.sessions} />
              <AddRow
                label={own.create}
                onPress={() => router.push("/sport/edit" as Href)}
              />
              <ProgramChange />
            </>
          ) : (
            <PlanStarter />
          )}
          <SportPreferences settings={data.settings} />
        </Animated.View>
      )}
    </Page>
  );
}

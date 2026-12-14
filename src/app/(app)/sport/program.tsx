import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useRoutinesT } from "@/i18n/routines-messages";
import { useSportT } from "@/i18n/sport-messages";
import { fmt, target, useProgram, weekdayName } from "@/modules/sport/model";
import { PlanStarter } from "@/modules/sport/plan-starter";
import {
  ProgramChange,
  SportPreferences,
} from "@/modules/sport/program-editor";
import { Pill } from "@/ui/check-row";
import { DumbbellIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Programme : la semaine type, sa modification en langage naturel, les préférences. */
export default function ProgramScreen() {
  const t = useSportT();
  const moments = useRoutinesT().moments;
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
        <Animated.View entering={FadeInDown.duration(300)} className="gap-4">
          {plan ? (
            <>
              <Text className="-mt-4 text-sm text-muted">
                {fmt(t.program.since, {
                  date: new Intl.DateTimeFormat(deviceLocale, {
                    day: "numeric",
                    month: "long",
                  }).format(new Date(plan.createdAt)),
                })}
              </Text>
              {plan.note ? (
                <Text className="text-base leading-6 text-soft">
                  {plan.note}
                </Text>
              ) : null}
              {plan.sessions.map((s) => (
                <ToneBlock
                  key={s.id}
                  tone="sport"
                  icon={DumbbellIcon}
                  title={`${weekdayName(s.day)}${s.moment ? ` · ${moments[s.moment]}` : ""}`}
                  aside={<Pill label={`${s.durationMin} min`} />}
                >
                  <View className="gap-1">
                    <Text className="font-display text-xl text-fg">
                      {s.title}
                    </Text>
                    {s.focus ? (
                      <Text className="text-sm text-muted">{s.focus}</Text>
                    ) : null}
                  </View>
                  <View>
                    {s.exercises.map((e) => (
                      <View
                        key={e.key}
                        className="flex-row items-baseline justify-between gap-3 py-2"
                      >
                        <Text className="flex-1 text-base text-fg">
                          {e.name}
                        </Text>
                        <Text className="text-sm font-semibold text-sport">
                          {target(e)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </ToneBlock>
              ))}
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

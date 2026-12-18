import { ThreadList } from "@/ui/thread-list";
import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useRoutinesT } from "@/i18n/routines-messages";
import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { fmt, target, useProgram, weekdayName } from "@/modules/sport/model";
import { PlanStarter } from "@/modules/sport/plan-starter";
import {
  ProgramChange,
  SportPreferences,
} from "@/modules/sport/program-editor";
import { LinkedBlocks, TonePill } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { AddRow } from "@/ui/add-row";
import { Button } from "@/ui/button";
import { DumbbellIcon, PencilIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Programme : la semaine type, sa modification en langage naturel, les préférences. */
export default function ProgramScreen() {
  const t = useSportT();
  const own = useSportSessionT();
  const moments = useRoutinesT().moments;
  const { colors } = useTheme();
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
              <LinkedBlocks>
                {plan.sessions.map((s) => (
                  <ToneBlock
                    key={s.id}
                    tone="sport"
                    icon={DumbbellIcon}
                    title={`${weekdayName(s.day)}${s.moment ? ` · ${moments[s.moment]}` : ""}`}
                    aside={
                      <TonePill
                        label={`${s.custom ? `${own.mine} · ` : ""}${s.durationMin} min`}
                        color={colors.sport}
                      />
                    }
                  >
                    <View className="gap-1">
                      <Text className="font-display text-xl text-fg">
                        {s.title}
                      </Text>
                      {s.focus ? (
                        <Text className="text-sm text-muted">{s.focus}</Text>
                      ) : null}
                    </View>
                    <ThreadList
                      color={colors.sport}
                      items={s.exercises.map((e, i) => ({
                        key: `${i}-${e.key}`,
                        content: (
                          <View className="gap-0.5">
                            <View className="flex-row items-baseline justify-between gap-3">
                              <Text className="flex-1 font-medium text-base text-fg">
                                {e.name}
                              </Text>
                              <Text className="font-display text-sm text-sport">
                                {target(e)}
                              </Text>
                            </View>
                            {e.description ? (
                              <Text className="text-sm text-muted">
                                {e.description}
                              </Text>
                            ) : null}
                            <Text className="text-xs text-muted">
                              {fmt(t.program.rest, { seconds: e.restSec })}
                            </Text>
                          </View>
                        ),
                      }))}
                    />
                    <View className="flex-row items-center gap-3 pt-2">
                      <Button
                        label={own.start}
                        variant="secondary"
                        className="flex-1"
                        onPress={() =>
                          router.push({
                            pathname: "/sport/session",
                            params: { id: s.id },
                          } as Href)
                        }
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={fmt(own.editLabel, {
                          name: s.title,
                        })}
                        onPress={() =>
                          router.push({
                            pathname: "/sport/edit",
                            params: { id: s.id },
                          } as Href)
                        }
                        className="size-14 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
                      >
                        <PencilIcon size={20} color={colors.fg} />
                      </Pressable>
                    </View>
                  </ToneBlock>
                ))}
              </LinkedBlocks>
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

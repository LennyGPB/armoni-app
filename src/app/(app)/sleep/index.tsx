import { useState } from "react";
import { Switch, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { shiftLocalDay } from "@/dump/model";
import { useSleepT } from "@/i18n/sleep-messages";
import { fmt, formatMinutes } from "@/modules/life";
import { LiquidTube, TonePill } from "@/modules/routines/liquid-parts";
import { NightBars } from "@/modules/sleep/night-bars";
import { NightSheet } from "@/modules/sleep/night-sheet";
import {
  FACTOR_ICONS,
  RHYTHM_NIGHTS,
  useSetAlign,
  useSleep,
  type Night,
  type SleepPage,
} from "@/modules/sleep/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { Face } from "@/ui/face";
import { GAP } from "@/ui/gap";
import { Hero } from "@/ui/hero";
import { ChartIcon, MoonIcon, SparkIcon, SunIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Sommeil : la nuit passée, la semaine, le vrai rythme et ce qui joue dessus. */
export default function SleepScreen() {
  const t = useSleepT();
  const { data, isPending, refetch, isRefetching } = useSleep();
  const [day, setDay] = useState<string | null>(null);
  const tonight = data?.nights.find((n) => n.day === data.today) ?? null;
  return (
    <Page
      title={t.title}
      backLabel={t.back}
      refreshing={isRefetching && !isPending}
      onRefresh={() => void refetch()}
      footer={
        data ? (
          tonight ? (
            <Button
              variant="secondary"
              label={t.edit}
              onPress={() => setDay(data.today)}
            />
          ) : (
            <LiquidButton label={t.note} onPress={() => setDay(data.today)} />
          )
        ) : null
      }
    >
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={4} />
        </>
      ) : data ? (
        <Content data={data} tonight={tonight} onPick={setDay} />
      ) : (
        <LoadError onRetry={() => void refetch()} />
      )}
      {data && day ? (
        <NightSheet
          key={day}
          page={data}
          day={day}
          night={data.nights.find((n) => n.day === day) ?? null}
          onClose={() => setDay(null)}
        />
      ) : null}
    </Page>
  );
}

function Content({
  data,
  tonight,
  onPick,
}: {
  data: SleepPage;
  tonight: Night | null;
  onPick: (day: string) => void;
}) {
  const t = useSleepT();
  const { colors } = useTheme();
  const tone = colors.sleep;
  const days = Array.from({ length: 7 }, (_, i) =>
    shiftLocalDay(data.today, i - 6),
  );
  return (
    <Animated.View entering={FadeInDown.duration(300)} style={{ gap: GAP }}>
      {tonight ? (
        <LastNight night={tonight} goal={data.goalMin} />
      ) : (
        <Hero
          tone="sleep"
          icon={MoonIcon}
          title={t.emptyTitle}
          body={data.nightsCount === 0 ? t.emptyBody : undefined}
        />
      )}

      {data.nightsCount > 0 ? (
        <ToneBlock
          tone="sleep"
          icon={ChartIcon}
          title={t.nights}
          aside={
            data.averageMin ? (
              <TonePill
                color={tone}
                label={fmt(t.average, { time: formatMinutes(data.averageMin) })}
              />
            ) : null
          }
        >
          <View className="pb-1 pt-2">
            <NightBars
              days={days}
              nights={data.nights}
              onPick={onPick}
              color={tone}
            />
          </View>
        </ToneBlock>
      ) : null}

      {data.nightsCount > 0 ? <Rhythm data={data} /> : null}

      {data.trends.length > 0 ? (
        <ToneBlock tone="sleep" icon={SparkIcon} title={t.trends}>
          <View className="gap-4 py-2">
            {data.trends.map((trend) => (
              <View
                key={trend.factor}
                className="flex-row items-center gap-3.5"
              >
                <BubbleIcon
                  tone="sleep"
                  icon={FACTOR_ICONS[trend.factor]}
                  size={44}
                />
                <View className="flex-1">
                  <Text className="font-medium text-base text-fg">
                    {t.factors[trend.factor]}
                  </Text>
                  <Text className="text-sm text-soft">
                    {trend.minutes
                      ? fmt(trend.minutes < 0 ? t.less : t.more, {
                          time: formatMinutes(Math.abs(trend.minutes)),
                        })
                      : t[trend.effect]}
                  </Text>
                </View>
                <Face
                  level={trend.effect === "better" ? 5 : 1}
                  size={34}
                  color={tone}
                />
              </View>
            ))}
          </View>
        </ToneBlock>
      ) : null}
    </Animated.View>
  );
}

/** La nuit passée : sa durée en grand, remplie jusqu'à la nuit idéale. */
function LastNight({ night, goal }: { night: Night; goal: number }) {
  const t = useSleepT();
  const { colors } = useTheme();
  const tone = colors.sleep;
  const slept = night.durationMin;
  return (
    <ToneBlock
      tone="sleep"
      icon={MoonIcon}
      title={t.tonight}
      aside={
        night.quality ? (
          <View
            className="size-11 items-center justify-center rounded-full"
            style={{ backgroundColor: `${tone}1f` }}
          >
            <Face level={[1, 3, 5][night.quality - 1]} size={34} color={tone} />
          </View>
        ) : null
      }
    >
      <View className="gap-4 pb-2">
        <View>
          <Text className="font-display text-[44px] leading-[56px] tracking-tight text-fg">
            {slept ? formatMinutes(slept) : "…"}
          </Text>
          {night.bedTime && night.wakeTime ? (
            <Text className="text-base text-soft">
              {fmt(t.from, { bed: night.bedTime, wake: night.wakeTime })}
            </Text>
          ) : null}
        </View>
        {slept ? (
          <LiquidTube
            percent={(slept / goal) * 100}
            color={tone}
            label={formatMinutes(slept)}
          />
        ) : null}
      </View>
    </ToneBlock>
  );
}

/** Le rythme se devine en cinq nuits ; ensuite, il peut régler le brief et le check-in. */
function Rhythm({ data }: { data: SleepPage }) {
  const t = useSleepT();
  const { colors } = useTheme();
  const tone = colors.sleep;
  const align = useSetAlign();
  return (
    <ToneBlock
      tone="sleep"
      icon={SunIcon}
      title={t.rhythm}
      aside={
        data.rhythm ? (
          <TonePill
            color={tone}
            label={formatMinutes(data.rhythm.durationMin)}
          />
        ) : null
      }
    >
      {data.rhythm ? (
        <View className="gap-4 pb-1">
          <Text className="font-display text-2xl leading-8 tracking-tight text-fg">
            {fmt(t.from, {
              bed: data.rhythm.bedTime,
              wake: data.rhythm.wakeTime,
            })}
          </Text>
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Text className="font-medium text-base text-fg">{t.align}</Text>
              <Text className="text-sm text-muted">
                {data.align
                  ? fmt(t.alignOn, {
                      brief: data.briefTime,
                      checkin: data.checkinTime,
                    })
                  : t.alignOff}
              </Text>
            </View>
            <Switch
              accessibilityLabel={t.align}
              value={data.align}
              onValueChange={(next) => align.mutate(next)}
              trackColor={{ true: tone, false: colors.muted }}
              thumbColor="#ffffff"
              ios_backgroundColor={colors.muted}
            />
          </View>
        </View>
      ) : (
        <View className="gap-3 pb-2">
          <LiquidTube
            percent={(data.nightsCount / RHYTHM_NIGHTS) * 100}
            color={tone}
            label={t.rhythm}
          />
          <Text className="text-sm text-soft">
            {fmt(t.learning, {
              count: Math.max(1, RHYTHM_NIGHTS - data.nightsCount),
            })}
          </Text>
        </View>
      )}
    </ToneBlock>
  );
}

import { BubbleIcon } from "@/ui/bubble-icon";
import { WeekThread, type WeekDay } from "@/ui/week-thread";
import { ThreadList } from "@/ui/thread-list";
import { LiquidButton } from "@/ui/liquid-button";
import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useRoutinesT } from "@/i18n/routines-messages";
import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import {
  fmt,
  formatDay,
  unitKey,
  useSport,
  type SportPage,
  type WeekDayStatus,
} from "@/modules/sport/model";
import { usePlanStarter } from "@/modules/sport/plan-starter";
import { ProgressChart } from "@/modules/sport/progress-chart";
import {
  Drop as DropMark,
  LinkedBlocks,
  TonePill,
} from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import {
  ArrowRightIcon,
  ChartIcon,
  CheckIcon,
  DumbbellIcon,
  LeafIcon,
  RepeatIcon,
} from "@/ui/icons";
import { AddRow } from "@/ui/add-row";
import { Button } from "@/ui/button";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Sport : séance du jour, la semaine, les progrès ; sans programme, on le génère. */
export default function SportScreen() {
  const t = useSportT();
  const { data, isPending, isError, refetch, isRefetching } = useSport();
  const starter = usePlanStarter();

  return (
    <Page
      title={t.title}
      backLabel={t.history.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={data && !data.hasPlan ? starter.footer : null}
    >
      {isPending ? (
        <>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={1} />
          <SkeletonCard lines={2} />
        </>
      ) : isError || !data ? (
        <Text className="text-base text-muted">{t.session.error}</Text>
      ) : !data.hasPlan ? (
        starter.body
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-8">
          <LinkedBlocks>
            <Today data={data} />
            <Week data={data} />
            <Progress data={data} />
          </LinkedBlocks>
          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <LinkRow label={t.links.program} href="/sport/program" />
            <LinkRow label={t.links.history} href="/sport/history" />
          </View>
        </Animated.View>
      )}
    </Page>
  );
}

function LinkRow({ label, href }: { label: string; href: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href as Href)}
      hitSlop={8}
      className="flex-row items-center gap-1.5 py-2 active:opacity-60"
    >
      <Text className="font-medium text-sm text-muted">{label}</Text>
      <ArrowRightIcon size={16} color={colors.muted} />
    </Pressable>
  );
}

function Today({ data }: { data: SportPage }) {
  const t = useSportT();
  const own = useSportSessionT();
  const moments = useRoutinesT().moments;
  const { colors } = useTheme();
  const session = data.session;

  if (!session) {
    const next = data.week.days.find(
      (d) => d.day > data.today && d.status === "upcoming",
    );
    return (
      <ToneBlock tone="sport" icon={DumbbellIcon} title={t.today.label}>
        <View className="flex-row items-center gap-5 py-2">
          <BubbleIcon
            tone="sport"
            icon={data.todayDone ? CheckIcon : LeafIcon}
            size={72}
            lively
          />
          <View className="flex-1 gap-1">
            <Text className="font-display text-xl text-fg">
              {data.todayDone ? t.today.done : t.today.rest}
            </Text>
            <Text className="text-sm leading-5 text-soft">
              {data.todayDone
                ? t.today.doneHint
                : next?.session
                  ? fmt(t.today.restHint, {
                      title: next.session.title,
                      day: formatDay(next.day, {
                        weekday: "long",
                      }).toLowerCase(),
                    })
                  : t.today.restNone}
            </Text>
          </View>
        </View>
      </ToneBlock>
    );
  }

  return (
    <ToneBlock tone="sport" icon={DumbbellIcon} title={t.today.label}>
      <View className="gap-5 pt-1">
        {session.moved ? (
          <View className="flex-row">
            <TonePill label={t.today.catchUp} color={colors.sport} />
          </View>
        ) : null}
        <View className="gap-1.5">
          <Text className="font-display text-[30px] leading-[39px] tracking-tight text-fg">
            {session.title}
          </Text>
          <Text className="text-base text-soft">
            {[
              session.moment ? moments[session.moment] : null,
              fmt(t.today.minutes, { count: session.durationMin }),
              fmt(t.today.exercises, { count: session.exercises.length }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </View>
        {session.light ? (
          <Text className="rounded-2xl bg-accent/10 px-4 py-3 text-sm text-soft">
            {t.today.light}
          </Text>
        ) : null}
        {/* Le parcours de la séance, exercice après exercice. */}
        <ThreadList
          color={colors.sport}
          items={session.exercises.map((exercise, i) => ({
            key: `${i}-${exercise.key}`,
            content: (
              <Text className="text-base text-fg" numberOfLines={1}>
                {exercise.name}
              </Text>
            ),
          }))}
        />
        <View className="gap-2">
          <LiquidButton
            label={t.today.start}
            onPress={() => router.push("/sport/session" as Href)}
          />
          <Button
            label={own.other}
            variant="ghost"
            onPress={() => router.push("/sport/program" as Href)}
          />
        </View>
      </View>
    </ToneBlock>
  );
}

const WEEK_STATE: Record<WeekDayStatus, WeekDay["state"]> = {
  done: "done",
  free: "done",
  today: "next",
  upcoming: "next",
  missed: "missed",
  rest: "rest",
};

function Week({ data }: { data: SportPage }) {
  const t = useSportT();
  const own = useSportSessionT();
  const { colors } = useTheme();
  return (
    <ToneBlock
      tone="sport"
      icon={RepeatIcon}
      title={t.week.title}
      aside={
        <TonePill
          color={colors.sport}
          label={fmt(t.week.count, {
            done: data.week.done,
            planned: data.week.planned,
          })}
        />
      }
    >
      <WeekThread
        color={colors.sport}
        days={data.week.days.map((day) => ({
          key: day.day,
          letter: formatDay(day.day, { weekday: "narrow" }),
          accessibilityLabel: `${formatDay(day.day, { weekday: "long" })} : ${t.week.status[day.status]}`,
          state: WEEK_STATE[day.status],
          today: day.day === data.today,
        }))}
      />
      <AddRow
        label={own.create}
        onPress={() => router.push("/sport/edit" as Href)}
      />
    </ToneBlock>
  );
}

function Progress({ data }: { data: SportPage }) {
  const t = useSportT();
  const { colors } = useTheme();
  const has = data.records.length > 0 || data.progress.length > 0;
  return (
    <ToneBlock tone="sport" icon={ChartIcon} title={t.progress.title}>
      {!has ? (
        <Text className="text-sm text-muted">{t.progress.empty}</Text>
      ) : null}
      {data.records.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {data.records.map((record) => (
            <View
              key={`${record.exerciseKey}-${record.date}`}
              className="flex-row items-center gap-2 rounded-full px-3.5 py-1.5"
              style={{
                borderWidth: 1,
                borderColor: `${colors.sport}4d`,
                backgroundColor: `${colors.sport}1a`,
              }}
            >
              <DropMark color={colors.sport} />
              <Text className="text-sm font-semibold text-fg">
                {record.exerciseName}
              </Text>
              <Text className="text-sm text-soft">
                {fmt(t.progress.unit[unitKey(record.kind)], {
                  value: record.value,
                })}
              </Text>
              <Text className="text-xs text-muted">
                {formatDay(record.date, { day: "numeric", month: "short" })}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {data.progress.map((series) => (
        <ProgressChart
          key={series.key}
          title={series.unit === "km" ? t.progress.distance : series.name}
          points={series.points}
          unit={series.unit}
        />
      ))}
    </ToneBlock>
  );
}

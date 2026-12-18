import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useRoutinesT } from "@/i18n/routines-messages";
import { useSportT } from "@/i18n/sport-messages";
import {
  fmt,
  formatDay,
  unitKey,
  useSport,
  type SportPage,
  type WeekDayStatus,
} from "@/modules/sport/model";
import { PlanStarter } from "@/modules/sport/plan-starter";
import { ProgressChart } from "@/modules/sport/progress-chart";
import {
  Drop as DropMark,
  LinkedBlocks,
  TonePill,
} from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Pill } from "@/ui/check-row";
import { Entity } from "@/ui/entity";
import {
  ArrowRightIcon,
  ChartIcon,
  DumbbellIcon,
  RepeatIcon,
} from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Sport : séance du jour, la semaine, les progrès ; sans programme, on le génère. */
export default function SportScreen() {
  const t = useSportT();
  const { data, isPending, isError, refetch, isRefetching } = useSport();

  return (
    <Page
      title={t.title}
      backLabel={t.history.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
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
        <PlanStarter />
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
          <Entity size="md" />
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
        {session.moment || session.moved ? (
          <View className="flex-row flex-wrap items-center gap-2">
            {session.moment ? <Pill label={moments[session.moment]} /> : null}
            {session.moved ? (
              <TonePill label={t.today.catchUp} color={colors.sport} />
            ) : null}
          </View>
        ) : null}
        <View className="gap-1.5">
          <Text className="font-display text-[30px] leading-[39px] tracking-tight text-fg">
            {session.title}
          </Text>
          {session.focus ? (
            <Text className="text-base text-soft">{session.focus}</Text>
          ) : null}
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Chip label={fmt(t.today.minutes, { count: session.durationMin })} />
          <Chip
            label={fmt(t.today.exercises, { count: session.exercises.length })}
          />
        </View>
        {session.light ? (
          <Text className="rounded-2xl bg-accent/10 px-4 py-3 text-sm text-soft">
            {t.today.light}
          </Text>
        ) : null}
        <View className="gap-1.5">
          {session.exercises.slice(0, 4).map((exercise) => (
            <View key={exercise.key} className="flex-row items-center gap-2.5">
              <DropMark color={colors.sport} size={8} />
              <Text className="flex-1 text-sm text-muted" numberOfLines={1}>
                {exercise.name}
              </Text>
            </View>
          ))}
        </View>
        {/* Démarrer : pilule d'accent avec un « play » en goutte. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.today.start}
          onPress={() => router.push("/sport/session" as Href)}
          className="h-16 flex-row items-center gap-3 rounded-full bg-accent pl-2.5 pr-6 active:opacity-90"
        >
          <View
            className="size-11 items-center justify-center"
            style={{
              backgroundColor: `${colors.onAccent}2e`,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 19,
              borderBottomRightRadius: 23,
              borderBottomLeftRadius: 20,
            }}
          >
            <Svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              style={{ marginLeft: 2 }}
            >
              <Path d="M8 5.5v13l11-6.5z" fill={colors.onAccent} />
            </Svg>
          </View>
          <Text className="flex-1 font-display text-lg tracking-tight text-on-accent">
            {t.today.start}
          </Text>
          <ArrowRightIcon size={20} color={colors.onAccent} />
        </Pressable>
      </View>
    </ToneBlock>
  );
}

/** Pastille neutre plus grande (durée, nombre d'exercices). */
function Chip({ label }: { label: string }) {
  return (
    <View className="rounded-full bg-fg/6 px-3 py-1">
      <Text className="font-medium text-sm text-fg">{label}</Text>
    </View>
  );
}

function Drop({
  status,
  color,
  muted,
}: {
  status: WeekDayStatus;
  color: string;
  muted: string;
}) {
  if (status === "rest")
    return <View className="size-1.5 rounded-full bg-fg/15" />;
  const shape = {
    width: 14,
    height: 14,
    borderTopLeftRadius: 7,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    transform: [{ rotate: "45deg" }],
  } as const;
  const style =
    status === "done"
      ? { backgroundColor: color }
      : status === "free"
        ? { backgroundColor: `${color}73` }
        : status === "today"
          ? {
              borderWidth: 2,
              borderStyle: "dashed" as const,
              borderColor: color,
            }
          : status === "upcoming"
            ? { borderWidth: 2, borderColor: `${color}99` }
            : { backgroundColor: muted };
  return <View style={{ ...shape, ...style }} />;
}

function Week({ data }: { data: SportPage }) {
  const t = useSportT();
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
      <View className="flex-row justify-between py-1">
        {data.week.days.map((day) => (
          <View
            key={day.day}
            accessible
            accessibilityLabel={`${formatDay(day.day, { weekday: "long" })} : ${t.week.status[day.status]}`}
            className="flex-1 items-center gap-2"
          >
            <Text
              className={`text-xs font-semibold uppercase ${day.day === data.today ? "text-sport" : "text-muted"}`}
            >
              {formatDay(day.day, { weekday: "narrow" })}
            </Text>
            <View className="size-4 items-center justify-center">
              <Drop
                status={day.status}
                color={colors.sport}
                muted={`${colors.fg}26`}
              />
            </View>
          </View>
        ))}
      </View>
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

import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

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
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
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
        <Animated.View entering={FadeInDown.duration(300)} className="gap-4">
          <Today data={data} />
          <Week data={data} />
          <Progress data={data} />
          <View>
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
      className="flex-row items-center justify-between px-1 py-3.5"
    >
      <Text className="text-base font-semibold text-fg">{label}</Text>
      <ArrowRightIcon size={18} color={colors.soft} />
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
      <View className="gap-4 pt-1">
        <View className="gap-1.5">
          <Text className="font-display text-[28px] leading-9 text-fg">
            {session.title}
          </Text>
          {session.focus ? (
            <Text className="text-base text-soft">{session.focus}</Text>
          ) : null}
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Pill label={fmt(t.today.minutes, { count: session.durationMin })} />
          <Pill
            label={fmt(t.today.exercises, { count: session.exercises.length })}
          />
          {session.moment ? <Pill label={moments[session.moment]} /> : null}
          {session.moved ? <Pill label={t.today.catchUp} /> : null}
        </View>
        {session.light ? (
          <Text className="text-sm text-soft">{t.today.light}</Text>
        ) : null}
        <Button
          label={t.today.start}
          onPress={() => router.push("/sport/session" as Href)}
          trailing={<ArrowRightIcon size={18} color={colors.onAccent} />}
        />
      </View>
    </ToneBlock>
  );
}

function Drop({ status, color }: { status: WeekDayStatus; color: string }) {
  if (status === "rest")
    return <View className="size-1.5 rounded-full bg-fg/15" />;
  const style =
    status === "done"
      ? { backgroundColor: color }
      : status === "free"
        ? { backgroundColor: color, opacity: 0.45 }
        : status === "today"
          ? {
              borderWidth: 2,
              borderStyle: "dashed" as const,
              borderColor: color,
            }
          : status === "upcoming"
            ? { borderWidth: 2, borderColor: color, opacity: 0.6 }
            : undefined;
  return (
    <View
      className={`size-3.5 rounded-full ${status === "missed" ? "bg-fg/15" : ""}`}
      style={style}
    />
  );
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
        <Pill
          label={fmt(t.week.count, {
            done: data.week.done,
            planned: data.week.planned,
          })}
        />
      }
    >
      <View className="flex-row justify-between pt-1">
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
              <Drop status={day.status} color={colors.sport} />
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
      {data.records.map((record) => (
        <Row
          key={`${record.exerciseKey}-${record.date}`}
          dot={colors.sport}
          title={record.exerciseName}
          value={fmt(t.progress.unit[unitKey(record.kind)], {
            value: record.value,
          })}
          hint={formatDay(record.date, { day: "numeric", month: "short" })}
        />
      ))}
      {data.progress.map((series) => {
        const first = series.points[0];
        const last = series.points[series.points.length - 1];
        return (
          <Row
            key={series.key}
            title={series.unit === "km" ? t.progress.distance : series.name}
            value={`${first.value} → ${fmt(t.progress.unit[series.unit], { value: last.value })}`}
          />
        );
      })}
    </ToneBlock>
  );
}

function Row({
  title,
  value,
  hint,
  dot,
}: {
  title: string;
  value: string;
  hint?: string;
  dot?: string;
}): ReactNode {
  return (
    <View className="flex-row items-center gap-3 py-1.5">
      {dot ? (
        <View
          className="size-2.5 rounded-full"
          style={{ backgroundColor: dot }}
        />
      ) : null}
      <Text className="flex-1 text-base text-fg" numberOfLines={1}>
        {title}
      </Text>
      <Text className="text-base font-semibold text-fg">{value}</Text>
      {hint ? <Text className="text-xs text-muted">{hint}</Text> : null}
    </View>
  );
}

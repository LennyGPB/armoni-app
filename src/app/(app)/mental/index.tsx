import { router, type Href } from "expo-router";
import { useState } from "react";
import { Linking, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { useMentalT } from "@/i18n/mental-messages";
import { fmt, formatDay } from "@/modules/life";
import { MoodCurve } from "@/modules/mental/mood-curve";
import {
  MOODS,
  useAddGratitude,
  useDeleteGratitude,
  useMental,
  useSaveMood,
  type MentalPage,
  type Mood,
} from "@/modules/mental/model";
import { Drop } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { RemoveButton } from "@/ui/add-row";
import { mix } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { LiveFace } from "@/ui/face";
import { FaceRow } from "@/ui/face-row";
import { GAP } from "@/ui/gap";
import { ChartIcon, HeartIcon, SparkIcon, SunIcon, WindIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

/** Mental : l'humeur du jour, trois bonnes choses, et deux minutes pour souffler. */
export default function MentalScreen() {
  const t = useMentalT();
  const { data, isPending, refetch, isRefetching } = useMental();
  return (
    <Page
      title={t.title}
      backLabel={t.back}
      refreshing={isRefetching && !isPending}
      onRefresh={() => void refetch()}
      footer={
        data ? (
          <LiquidButton
            label={data.breathedToday ? t.again : t.breathe}
            onPress={() => router.push("/mental/breathe" as Href)}
          />
        ) : null
      }
    >
      {isPending ? (
        <>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={2} />
        </>
      ) : data ? (
        <Content data={data} />
      ) : (
        <LoadError onRetry={() => void refetch()} />
      )}
    </Page>
  );
}

function Content({ data }: { data: MentalPage }) {
  const t = useMentalT();
  const { colors } = useTheme();
  const tone = colors.mental;
  const noted = data.days.filter((d) => d.mood).length;
  const score = (value: number) =>
    new Intl.NumberFormat(deviceLocale, { maximumFractionDigits: 1 }).format(
      value,
    );
  return (
    <Animated.View
      entering={FadeInDown.duration(300)}
      style={{ gap: GAP + 12 }}
    >
      <MoodPicker data={data} />

      <View style={{ gap: GAP }}>
        {data.support ? (
          <ToneBlock tone="mental" icon={HeartIcon} title={t.supportTitle}>
            <Text className="text-base leading-6 text-soft">{t.support}</Text>
            <Button
              variant="secondary"
              label={t.call}
              onPress={() => void Linking.openURL(t.supportUrl)}
            />
          </ToneBlock>
        ) : null}

        {data.busy && !data.breathedToday ? (
          <ToneBlock tone="mental" icon={WindIcon} title={t.busyTitle}>
            <Text className="pb-1 text-base leading-6 text-soft">
              {fmt(t.busyBody, { count: data.load })}
            </Text>
          </ToneBlock>
        ) : null}

        <Gratitudes data={data} />

        {data.memory ? (
          <ToneBlock tone="mental" icon={SparkIcon} title={t.memory}>
            <View className="gap-1 pb-1">
              <Text className="font-display text-lg leading-6 text-fg">
                {data.memory.text}
              </Text>
              <Text className="text-sm text-muted">
                {formatDay(data.memory.day, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </Text>
            </View>
          </ToneBlock>
        ) : null}

        {noted >= 2 ? (
          <ToneBlock tone="mental" icon={ChartIcon} title={t.days}>
            <MoodCurve days={data.days} color={tone} />
            {data.insight ? (
              <Text className="pb-1 text-sm leading-5 text-soft">
                {fmt(
                  data.insight.busy < data.insight.light
                    ? t.insightLower
                    : t.insightHigher,
                  {
                    busy: score(data.insight.busy),
                    light: score(data.insight.light),
                  },
                )}
              </Text>
            ) : null}
          </ToneBlock>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** La bulle prend le visage de l'humeur touchée ; le reste (pourquoi, un mot) vient après. */
function MoodPicker({ data }: { data: MentalPage }) {
  const t = useMentalT();
  const { colors } = useTheme();
  const tone = colors.mental;
  const save = useSaveMood();
  const tags = LIFE_MESSAGES[deviceLocale].dump.moodTags;
  const [note, setNote] = useState(data.note ?? "");
  const { mood } = data;
  // Jour dur : la matière se ternit ; beau jour : elle s'éclaire.
  const base = mix(tone, colors.muted, mood ? (5 - mood) * 0.14 : 0.3);
  const write = (patch: Partial<{ mood: Mood; tags: string[] }>) => {
    const next = patch.mood ?? mood;
    if (next)
      save.mutate({
        mood: next,
        tags: patch.tags ?? data.tags,
        note: note.trim() || null,
      });
  };
  return (
    <Animated.View
      layout={LinearTransition.duration(220)}
      className="items-center gap-5 pt-2"
    >
      <Entity
        size={148}
        lively
        gradient={[
          mix(base, "#ffffff", 0.62),
          base,
          mix(base, "#000000", 0.42),
        ]}
      >
        <LiveFace level={mood ?? 3} size={104} color="rgba(255,255,255,0.94)" />
      </Entity>
      <Text
        accessibilityLiveRegion="polite"
        className="font-display text-[28px] leading-9 tracking-tight text-fg"
      >
        {mood ? t.moods[mood - 1] : t.ask}
      </Text>
      <FaceRow
        levels={MOODS}
        labels={t.moods}
        value={mood ? mood - 1 : null}
        onPick={(i) => write({ mood: MOODS[i] })}
        color={tone}
      />
      {mood ? (
        <Animated.View
          entering={FadeIn.duration(260)}
          className="gap-4 self-stretch pt-2"
        >
          <ChipGroup
            label={t.about}
            multiple
            options={Object.entries(tags).map(([value, label]) => ({
              value,
              label,
            }))}
            value={data.tags}
            onChange={(next) => write({ tags: next })}
          />
          <BareInput
            accessibilityLabel={t.note}
            placeholder={t.note}
            value={note}
            maxLength={500}
            onChangeText={setNote}
            onBlur={() => {
              if ((note.trim() || null) !== data.note) write({});
            }}
          />
        </Animated.View>
      ) : null}
      {save.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
    </Animated.View>
  );
}

function Gratitudes({ data }: { data: MentalPage }) {
  const t = useMentalT();
  const { colors } = useTheme();
  const add = useAddGratitude();
  const remove = useDeleteGratitude();
  const [text, setText] = useState("");
  const count = data.gratitudes.length;
  const send = () => {
    const clean = text.trim();
    if (!clean) return;
    setText("");
    add.mutate(clean, { onError: () => setText(clean) });
  };
  return (
    <ToneBlock
      tone="mental"
      icon={SunIcon}
      title={t.good}
      aside={
        <View className="flex-row items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <Drop
              key={i}
              size={13}
              color={colors.mental}
              outline={i >= count}
            />
          ))}
        </View>
      }
    >
      {count > 0 ? (
        <ThreadList
          color={colors.mental}
          items={data.gratitudes.map((g) => ({
            key: g.id,
            content: (
              <Text className="text-base leading-6 text-fg">{g.text}</Text>
            ),
            aside: (
              <RemoveButton
                label={fmt(t.remove, { text: g.text })}
                onPress={() => remove.mutate(g.id)}
              />
            ),
          }))}
        />
      ) : null}
      {count < 3 ? (
        <BareInput
          accessibilityLabel={t.goodPlaceholders[count]}
          placeholder={t.goodPlaceholders[count]}
          value={text}
          maxLength={280}
          returnKeyType="done"
          onChangeText={setText}
          onSubmitEditing={send}
          onBlur={send}
        />
      ) : (
        <Text className="pb-1 text-sm text-muted">{t.goodAll}</Text>
      )}
      {add.isError || remove.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
    </ToneBlock>
  );
}

import { useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useCoupleT } from "@/i18n/couple-messages";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { BlobPlus } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { DateInput } from "@/ui/date-input";
import { Entity } from "@/ui/entity";
import { GlassSheet } from "@/ui/glass-sheet";
import {
  CoupleIcon,
  CupIcon,
  GiftIcon,
  HomeIcon,
  LeafIcon,
  SmileIcon,
  SparkIcon,
} from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { RangeCalendar } from "@/ui/range-calendar";

import { fmt } from "../life";
import {
  DATE_KINDS,
  IDEA_MOODS,
  useDeleteDate,
  useDeleteWish,
  useIdeas,
  useSaveDate,
  useSaveWish,
  WISH_KINDS,
  type IdeaMood,
  type ImportantDate,
  type Wish,
  type WishKind,
} from "./model";

/** Une envie (sortie ou cadeau) ; une sortie peut avoir son jour. */
export function WishSheet({
  wish,
  kind: firstKind,
  today,
  onClose,
}: {
  wish: Wish | null;
  kind: WishKind;
  today: string;
  onClose: () => void;
}) {
  const t = useCoupleT();
  const { height } = useWindowDimensions();
  const kinds = LIFE_MESSAGES[deviceLocale].dump.wishKinds;
  const [kind, setKind] = useState(wish?.kind ?? firstKind);
  const [text, setText] = useState(wish?.text ?? "");
  const [detail, setDetail] = useState(wish?.detail ?? "");
  const [dated, setDated] = useState(Boolean(wish?.plannedOn));
  const [day, setDay] = useState(wish?.plannedOn ?? null);
  const save = useSaveWish();
  const remove = useDeleteWish();
  const outing = kind === "outing";
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{t.sheet.wish}</Text>
      <ScrollView
        style={{ maxHeight: height * 0.56 }}
        contentContainerStyle={{ gap: 22 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ChipGroup
          linked
          options={WISH_KINDS.map((value) => ({
            value,
            label: kinds[value],
            icon: value === "gift" ? GiftIcon : CoupleIcon,
          }))}
          value={[kind]}
          onChange={(next) =>
            setKind(WISH_KINDS.find((k) => k === next[0]) ?? kind)
          }
        />
        <BareInput
          autoFocus={!wish}
          accessibilityLabel={t.sheet.wish}
          placeholder={t.sheet.wishPlaceholder}
          value={text}
          maxLength={160}
          onChangeText={setText}
        />
        <BareInput
          accessibilityLabel={t.sheet.detail}
          placeholder={t.sheet.detail}
          value={detail}
          maxLength={400}
          onChangeText={setDetail}
        />
        {outing ? (
          <View className="gap-4">
            <ChipGroup
              label={t.sheet.when}
              linked
              options={[
                { value: "later", label: t.sheet.later },
                { value: "day", label: t.sheet.day },
              ]}
              value={[dated ? "day" : "later"]}
              onChange={(next) => next[0] && setDated(next[0] === "day")}
            />
            {dated ? (
              <Animated.View entering={FadeIn.duration(200)}>
                <RangeCalendar
                  single
                  today={today}
                  value={{ start: day, end: null }}
                  onChange={(next) => setDay(next.start)}
                  labels={{ previous: t.sheet.previous, next: t.sheet.next }}
                />
              </Animated.View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      {save.isError || remove.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
      <View className="gap-3">
        {wish ? (
          <Button
            variant="ghost"
            label={t.sheet.delete}
            loading={remove.isPending}
            onPress={() => remove.mutate(wish.id, { onSuccess: onClose })}
          />
        ) : null}
        <LiquidButton
          label={t.sheet.save}
          disabled={!text.trim() || (outing && dated && !day)}
          loading={save.isPending}
          onPress={() =>
            save.mutate(
              {
                id: wish?.id ?? null,
                wish: {
                  text: text.trim(),
                  detail: detail.trim() || null,
                  kind,
                  plannedOn: outing && dated ? day : null,
                },
              },
              { onSuccess: onClose },
            )
          }
        />
      </View>
    </GlassSheet>
  );
}

/** Une date qui compte : elle revient chaque année, sauf « Autre ». */
export function DateSheet({
  date,
  onClose,
}: {
  date: ImportantDate | null;
  onClose: () => void;
}) {
  const t = useCoupleT();
  const kinds = LIFE_MESSAGES[deviceLocale].dump.dateKinds;
  const [title, setTitle] = useState(date?.title ?? "");
  const [kind, setKind] = useState(date?.kind ?? "birthday");
  const [day, setDay] = useState<string | null | undefined>(date?.date ?? null);
  const save = useSaveDate();
  const remove = useDeleteDate();
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{t.sheet.date}</Text>
      <ChipGroup
        linked
        options={DATE_KINDS.map((value) => ({ value, label: kinds[value] }))}
        value={[kind]}
        onChange={(next) =>
          setKind(DATE_KINDS.find((k) => k === next[0]) ?? kind)
        }
      />
      <BareInput
        accessibilityLabel={t.sheet.date}
        placeholder={t.sheet.datePlaceholder}
        value={title}
        maxLength={80}
        onChangeText={setTitle}
      />
      <View className="gap-1">
        <Text className="font-medium text-sm text-soft">
          {t.sheet.dateWhen}
        </Text>
        <DateInput
          label={t.sheet.dateWhen}
          value={day ?? null}
          onChange={setDay}
        />
      </View>
      {save.isError || remove.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
      <View className="gap-3">
        {date ? (
          <Button
            variant="ghost"
            label={t.sheet.delete}
            loading={remove.isPending}
            onPress={() => remove.mutate(date.id, { onSuccess: onClose })}
          />
        ) : null}
        <LiquidButton
          label={t.sheet.save}
          disabled={!title.trim() || !day}
          loading={save.isPending}
          onPress={() =>
            day &&
            save.mutate(
              {
                id: date?.id ?? null,
                date: {
                  title: title.trim(),
                  kind,
                  date: day,
                  yearly: kind !== "other",
                },
              },
              { onSuccess: onClose },
            )
          }
        />
      </View>
    </GlassSheet>
  );
}

const MOOD_ICONS = {
  calm: LeafIcon,
  fun: SmileIcon,
  new: SparkIcon,
  home: HomeIcon,
} as const;

/** Trois idées de sortie selon l'envie du moment ; on garde celles qui plaisent. */
export function IdeasSheet({ onClose }: { onClose: () => void }) {
  const t = useCoupleT();
  const { colors } = useTheme();
  const [mood, setMood] = useState<IdeaMood | null>(null);
  const [kept, setKept] = useState<string[]>([]);
  const ideas = useIdeas();
  const save = useSaveWish();
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{t.ideas.title}</Text>
      <ChipGroup
        options={IDEA_MOODS.map((value) => ({
          value,
          label: t.ideas.moods[value],
          icon: MOOD_ICONS[value],
        }))}
        value={mood ? [mood] : []}
        onChange={(next) =>
          setMood(IDEA_MOODS.find((m) => m === next[0]) ?? null)
        }
      />
      {ideas.isPending ? (
        <View className="items-center gap-4 py-6">
          <Entity size={96} lively>
            <CupIcon size={40} color="rgba(255,255,255,0.94)" />
          </Entity>
          <Text className="text-base text-soft">{t.ideas.searching}</Text>
        </View>
      ) : ideas.data?.length ? (
        <View className="gap-1">
          {ideas.data.map((idea, i) => {
            const done = kept.includes(idea.title);
            return (
              <Animated.View
                key={idea.title}
                entering={FadeInDown.delay(i * 110)
                  .springify()
                  .damping(16)}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={fmt(t.ideas.keep, { title: idea.title })}
                  accessibilityState={{ selected: done }}
                  disabled={done}
                  onPress={() => {
                    setKept([...kept, idea.title]);
                    save.mutate(
                      {
                        id: null,
                        wish: {
                          text: idea.title.slice(0, 160),
                          detail: idea.detail.slice(0, 400) || null,
                          kind: "outing",
                          plannedOn: null,
                        },
                      },
                      {
                        onError: () =>
                          setKept((list) =>
                            list.filter((x) => x !== idea.title),
                          ),
                      },
                    );
                  }}
                  className="flex-row items-center gap-3 py-2.5 active:opacity-70"
                >
                  <View className="flex-1 gap-0.5">
                    <Text className="font-display text-lg leading-6 text-fg">
                      {idea.title}
                    </Text>
                    <Text className="text-sm leading-5 text-soft">
                      {idea.detail}
                    </Text>
                  </View>
                  <BlobPlus done={done} color={colors.couple} />
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      ) : null}
      {ideas.isError || save.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : ideas.data?.length === 0 ? (
        <Text className="text-sm text-soft">{t.ideas.none}</Text>
      ) : null}
      <LiquidButton
        label={ideas.data?.length ? t.ideas.again : t.ideas.search}
        loading={ideas.isPending}
        onPress={() => ideas.mutate(mood)}
      />
    </GlassSheet>
  );
}

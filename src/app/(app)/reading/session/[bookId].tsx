import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useReadingT } from "@/i18n/reading-messages";
import { useReadingOwnT } from "@/i18n/reading-own-messages";
import {
  fmt,
  readingAction,
  useBook,
  useReadingMutation,
  type BookPage,
} from "@/modules/reading/model";
import { NoteSheet } from "@/modules/reading/note-sheet";
import { PagePicker, useSavePage } from "@/modules/reading/page-picker";
import { BookCover, RatingStars } from "@/modules/reading/parts";
import { LiquidTube } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { bottomSpace } from "@/ui/bottom-space";
import { mix } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { BookIcon, CloseIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { Skeleton } from "@/ui/skeleton";

/** Mode lecture : l'écran se fait oublier, puis demande la page atteinte. */
export default function ReadingSessionScreen() {
  const common = useT().common;
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { data, isPending } = useBook(bookId);
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 bg-bg px-5"
      style={{
        paddingTop: insets.top + 12,
        paddingBottom: bottomSpace(insets.bottom),
      }}
    >
      <Backdrop />
      {data ? (
        <Session bookId={bookId} data={data} />
      ) : (
        <View className="flex-1 items-center justify-center gap-5">
          {isPending ? (
            <Skeleton width={144} height={216} radius={14} />
          ) : (
            <>
              <Text className="text-base text-muted">{common.error}</Text>
              <Button
                label={common.retry}
                variant="secondary"
                onPress={() => router.back()}
              />
            </>
          )}
        </View>
      )}
    </View>
  );
}

const clockNow = () => Date.now();

function Session({ bookId, data }: { bookId: string; data: BookPage }) {
  const t = useReadingT();
  const own = useReadingOwnT();
  const { colors } = useTheme();
  // Un livre déjà lu qu'on rouvre : on repart de la première page.
  const [again] = useState(data.userBook?.status === "READ");
  const [current] = useState(again ? 0 : (data.userBook?.progressPages ?? 0));
  const [step, setStep] = useState<"read" | "page" | "done">("read");
  const [page, setPage] = useState(current);
  const [noting, setNoting] = useState(false);
  const save = useSavePage(bookId, current);

  function finish(value: number | null) {
    save.mutate(value, {
      onSuccess: () => {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        if (value === null) setPage(current);
        setStep("done");
      },
    });
  }

  if (step === "done")
    return <Done bookId={bookId} data={data} page={page} from={current} />;

  return (
    <View className="flex-1 gap-5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={own.close}
        hitSlop={10}
        onPress={() => router.back()}
        className="size-11 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
      >
        <CloseIcon size={18} color={colors.fg} />
      </Pressable>

      {step === "read" ? (
        <Animated.View
          entering={FadeIn.duration(400)}
          className="flex-1 items-center justify-center gap-10"
        >
          <CoverDrop data={data} />
          <View className="items-center gap-2 px-4">
            <Minutes />
            <Text numberOfLines={2} className="text-center text-base text-soft">
              {data.book.title}
            </Text>
          </View>
        </Animated.View>
      ) : (
        <Animated.View
          entering={FadeInDown.duration(300)}
          className="flex-1 items-center justify-center gap-10"
        >
          <Text className="text-center font-display text-[28px] leading-9 tracking-tight text-fg">
            {own.where}
          </Text>
          <PagePicker
            page={page}
            total={data.book.pageCount}
            onPage={setPage}
          />
          {save.isError ? (
            <Text className="text-sm text-danger">{t.errors.generic}</Text>
          ) : null}
        </Animated.View>
      )}

      <View className="gap-3">
        {step === "read" ? (
          <>
            <Button
              label={own.note}
              variant="secondary"
              onPress={() => setNoting(true)}
            />
            <LiquidButton label={own.finish} onPress={() => setStep("page")} />
          </>
        ) : (
          <>
            <Button
              label={own.unknown}
              variant="ghost"
              disabled={save.isPending}
              onPress={() => finish(null)}
            />
            <LiquidButton
              label={t.detail.save}
              disabled={page === current}
              loading={save.isPending}
              onPress={() => finish(page)}
            />
          </>
        )}
      </View>
      {noting ? (
        <NoteSheet bookId={bookId} onClose={() => setNoting(false)} />
      ) : null}
    </View>
  );
}

const DROP = 300;

/** Le livre posé dans une goutte pâle à sa couleur, avec deux gouttes qui s'en échappent. */
function CoverDrop({ data }: { data: BookPage }) {
  const { colors } = useTheme();
  const color = data.coverColor ?? colors.read;
  return (
    <View
      style={{
        width: DROP,
        height: DROP,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: `${color}2e`,
        borderTopLeftRadius: DROP * 0.56,
        borderTopRightRadius: DROP * 0.42,
        borderBottomRightRadius: DROP * 0.54,
        borderBottomLeftRadius: DROP * 0.45,
      }}
    >
      {[
        { right: 2, top: 30, size: 22 },
        { left: 6, top: 238, size: 14 },
      ].map(({ size, ...place }) => (
        <View
          key={size}
          style={{
            position: "absolute",
            ...place,
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: mix(colors.bg, color, 0.6),
          }}
        />
      ))}
      <BookCover uri={data.book.coverUrl} width={144} title={data.book.title} />
    </View>
  );
}

/** Le temps passé, à la minute : pas de secondes qui défilent pendant qu'on lit. */
function Minutes() {
  const own = useReadingOwnT();
  const [start] = useState(clockNow);
  const [now, setNow] = useState(start);
  useEffect(() => {
    const timer = setInterval(() => setNow(clockNow()), 5000);
    return () => clearInterval(timer);
  }, []);
  const minutes = Math.floor((now - start) / 60_000);
  return (
    <Text className="text-center font-display text-4xl leading-[50px] tracking-tight text-fg">
      {minutes > 0 ? fmt(own.minutes, { count: minutes }) : own.calm}
    </Text>
  );
}

function Done({
  bookId,
  data,
  page,
  from,
}: {
  bookId: string;
  data: BookPage;
  page: number;
  from: number;
}) {
  const t = useReadingT();
  const own = useReadingOwnT();
  const { colors } = useTheme();
  const total = data.book.pageCount;
  const finished = total !== null && page >= total;
  const percent = total ? Math.round((page / total) * 100) : null;
  const rate = useReadingMutation((rating: number | null) =>
    readingAction("setRating", { bookId, rating }),
  );
  return (
    <View className="flex-1">
      <View className="flex-1 justify-center">
        <Hero
          tone="read"
          icon={BookIcon}
          title={
            finished
              ? own.done
              : fmt(own.read, { count: Math.max(0, page - from) })
          }
          body={finished ? own.doneHint : own.readHint}
        >
          {finished ? (
            <RatingStars
              rating={data.userBook?.rating ?? null}
              disabled={rate.isPending}
              label={(count) => fmt(t.detail.rateLabel, { count })}
              onRate={(rating) => rate.mutate(rating)}
            />
          ) : percent !== null ? (
            <View className="w-full gap-4 px-6">
              <LiquidTube
                percent={percent}
                color={colors.read}
                label={fmt(t.progressLabel, { title: data.book.title })}
              />
              <Text className="text-center font-display text-lg text-accent">
                {fmt(t.progress, { percent })}
              </Text>
            </View>
          ) : null}
        </Hero>
      </View>
      <LiquidButton label={own.back} onPress={() => router.back()} />
    </View>
  );
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { BriefCard } from "@/home/brief-card";
import { DayProgram } from "@/home/day-program";
import { LinkCard } from "@/home/link-card";
import { HomeProgress } from "@/home/home-progress";
import { BRIEF_KEY, HOME_KEY, useHome, useHomeT } from "@/home/model";
import { useT } from "@/i18n";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { useReviewT } from "@/i18n/review-messages";
import { rpcOk } from "@/lib/rpc";
import { CARDS_KEY, ModuleSlider } from "@/modules/cards";
import { PROGRESS_KEY } from "@/progress/model";
import { useTheme } from "@/theme/theme";
import { ArrowRightIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { Screen } from "@/ui/screen";
import { LoadError } from "@/ui/load-error";
import { SkeletonCard } from "@/ui/skeleton";

function greeting(t: ReturnType<typeof useT>) {
  const hour = new Date().getHours();
  return hour < 12
    ? t.home.morning
    : hour < 18
      ? t.home.afternoon
      : t.home.evening;
}

/** Le soir, tant que le check-in n'est pas fait : il passe en tête. */
function CheckinCta() {
  const t = useHomeT();
  return (
    <View className="gap-4 rounded-4xl bg-surface p-6">
      <View className="gap-1">
        <Text className="font-display text-xl tracking-tight text-fg">
          {t.checkin.ctaTitle}
        </Text>
        <Text className="text-sm text-soft">{t.checkin.ctaBody}</Text>
      </View>
      <LiquidButton
        label={t.checkin.start}
        onPress={() => router.push("/checkin")}
      />
    </View>
  );
}

/** Dimanche soir → lundi : la revue de la semaine attend (on peut la passer). */
function ReviewCta({ week }: { week: string }) {
  const t = useReviewT();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const skip = useMutation({
    mutationFn: () => rpcOk("review", "skipReviewAction", week),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: HOME_KEY, exact: true }),
  });
  return (
    <View className="gap-4 overflow-hidden rounded-4xl border border-accent/25 bg-accent/10 p-6">
      {/* Une goutte dans le coin : la semaine se pose. */}
      <View
        className="absolute size-28 bg-accent/15"
        style={{
          top: -32,
          right: -32,
          borderTopLeftRadius: 64,
          borderTopRightRadius: 48,
          borderBottomRightRadius: 60,
          borderBottomLeftRadius: 52,
        }}
      />
      <View className="gap-1.5">
        <Text className="font-display text-lg tracking-tight text-fg">
          {t.review.card.title}
        </Text>
        <Text className="text-sm text-soft">{t.review.card.body}</Text>
      </View>
      {confirm ? (
        <View className="gap-2">
          <Text className="text-sm text-soft">{t.review.skipConfirm}</Text>
          <View className="flex-row flex-wrap items-center gap-2">
            <Pressable
              accessibilityRole="button"
              disabled={skip.isPending}
              onPress={() => skip.mutate()}
              className="h-10 justify-center rounded-full border border-fg/8 bg-surface px-4 active:opacity-70"
            >
              <Text className="font-semibold text-sm text-fg">
                {t.review.skipYes}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirm(false)}
              className="h-10 justify-center rounded-full px-4 active:opacity-70"
            >
              <Text className="font-semibold text-sm text-soft">
                {t.review.cancel}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View className="flex-row flex-wrap items-center gap-2">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/review")}
            className="h-10 flex-row items-center gap-2 rounded-full bg-accent px-4 active:opacity-80"
          >
            <Text className="font-semibold text-sm text-on-accent">
              {t.review.card.open}
            </Text>
            <ArrowRightIcon size={16} color={colors.onAccent} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirm(true)}
            className="h-10 justify-center rounded-full px-4 active:opacity-70"
          >
            <Text className="font-semibold text-sm text-soft">
              {t.review.card.skip}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/**
 * Accueil (comme le web) : check-in du soir en tête, revue de la semaine, brief, programme du
 * jour, modules, puis un rappel de progression. Le titre du haut salue.
 */
export default function HomeScreen() {
  const t = useT();
  const tc = useModuleCardsT();
  const queryClient = useQueryClient();
  const home = useHome();
  const showCheckin = home.data?.showCheckin ?? false;

  return (
    <Screen
      title={greeting(t)}
      refreshing={home.isRefetching}
      onRefresh={() => {
        void queryClient.invalidateQueries({ queryKey: HOME_KEY, exact: true });
        void queryClient.invalidateQueries({ queryKey: BRIEF_KEY });
        void queryClient.invalidateQueries({ queryKey: CARDS_KEY });
        void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
      }}
    >
      <View className="gap-9">
        {showCheckin ? (
          <Animated.View entering={FadeInDown.duration(350)}>
            <CheckinCta />
          </Animated.View>
        ) : null}

        {home.data?.reviewWeek ? (
          <Animated.View entering={FadeInDown.delay(40).duration(350)}>
            <ReviewCta week={home.data.reviewWeek} />
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.delay(80).duration(350)}>
          <BriefCard home={home.data} />
        </Animated.View>

        {home.data?.link ? (
          <LinkCard key={home.data.link.id} link={home.data.link} />
        ) : null}

        {/* Le programme reste visible le soir : le check-in passe juste devant. */}
        {home.data ? (
          <Animated.View entering={FadeInDown.delay(160).duration(350)}>
            <DayProgram data={home.data} />
          </Animated.View>
        ) : home.isError ? (
          <LoadError onRetry={() => void home.refetch()} />
        ) : (
          <SkeletonCard lines={3} />
        )}

        <Animated.View
          entering={FadeInDown.delay(220).duration(350)}
          className="gap-4"
        >
          <View className="flex-row items-baseline justify-between">
            <Text className="font-display text-lg tracking-tight text-fg">
              {tc.home.title}
            </Text>
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => router.push("/modules")}
            >
              <Text className="font-medium text-sm text-muted">
                {tc.home.manage}
              </Text>
            </Pressable>
          </View>
          <ModuleSlider />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(280).duration(350)}>
          <HomeProgress />
        </Animated.View>
      </View>
    </Screen>
  );
}

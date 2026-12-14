import { router } from "expo-router";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { BriefCard } from "@/home/brief-card";
import { DayProgram } from "@/home/day-program";
import { BRIEF_KEY, HOME_KEY, useHome, useHomeT } from "@/home/model";
import { useT } from "@/i18n";
import { useReviewT } from "@/i18n/review-messages";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { ArrowRightIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";

function greeting(t: ReturnType<typeof useT>) {
  const hour = new Date().getHours();
  return hour < 12
    ? t.home.morning
    : hour < 18
      ? t.home.afternoon
      : t.home.evening;
}

/** Le soir, tant que le check-in n'est pas fait : il passe devant tout le reste. */
function CheckinCta() {
  const t = useHomeT();
  const { colors } = useTheme();
  return (
    <View className="gap-4 rounded-4xl border border-fg/12 p-5">
      <View className="flex-row items-center gap-4">
        <Entity size="sm" lively />
        <View className="flex-1 gap-0.5">
          <Text className="font-display text-xl text-fg">
            {t.checkin.ctaTitle}
          </Text>
          <Text className="text-sm text-muted">{t.checkin.ctaBody}</Text>
        </View>
      </View>
      <Button
        label={t.checkin.start}
        onPress={() => router.push("/checkin")}
        trailing={<ArrowRightIcon size={18} color={colors.onAccent} />}
      />
    </View>
  );
}

/** Dimanche soir → lundi : le bilan de la semaine attend. */
function ReviewCta() {
  const t = useReviewT();
  const { colors } = useTheme();
  return (
    <View className="gap-4 rounded-4xl border border-fg/12 p-5">
      <View className="gap-0.5">
        <Text className="font-display text-xl text-fg">
          {t.review.card.title}
        </Text>
        <Text className="text-sm text-muted">{t.review.card.body}</Text>
      </View>
      <Button
        label={t.review.card.open}
        onPress={() => router.push("/review")}
        trailing={<ArrowRightIcon size={18} color={colors.onAccent} />}
      />
    </View>
  );
}

/** Accueil : salutation, check-in du soir, brief du jour, programme. */
export default function HomeScreen() {
  const t = useT();
  const { me } = useAuth();
  const queryClient = useQueryClient();
  const home = useHome();
  const firstName = home.data?.firstName ?? me?.name?.split(" ")[0];

  return (
    <Screen
      title={t.tabs.home}
      refreshing={home.isRefetching}
      onRefresh={() => {
        void queryClient.invalidateQueries({ queryKey: HOME_KEY, exact: true });
        void queryClient.invalidateQueries({ queryKey: BRIEF_KEY });
      }}
    >
      {me ? (
        <Animated.View entering={FadeInDown.duration(350)} className="gap-1">
          <Text className="font-display text-3xl tracking-tight text-fg">
            {greeting(t)}
            {firstName ? `, ${firstName}` : ""}
          </Text>
          <Text className="text-base text-muted">
            {new Date().toLocaleDateString(me.locale, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </Text>
        </Animated.View>
      ) : (
        <View className="gap-2">
          <Skeleton width="70%" height={32} />
          <Skeleton width="40%" height={16} />
        </View>
      )}

      {home.data?.showCheckin ? (
        <Animated.View entering={FadeInDown.delay(60).duration(350)}>
          <CheckinCta />
        </Animated.View>
      ) : null}

      {home.data?.reviewWeek && !home.data.showCheckin ? (
        <Animated.View entering={FadeInDown.delay(60).duration(350)}>
          <ReviewCta />
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(80).duration(350)}>
        <BriefCard />
      </Animated.View>

      {home.data ? (
        home.data.showCheckin ? null : (
          <Animated.View entering={FadeInDown.delay(160).duration(350)}>
            <DayProgram data={home.data} />
          </Animated.View>
        )
      ) : home.isError ? (
        <Text className="text-base text-muted">{t.common.error}</Text>
      ) : (
        <SkeletonCard lines={3} />
      )}
    </Screen>
  );
}

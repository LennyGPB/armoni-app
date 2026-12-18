import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useTravelT } from "@/i18n/travel-messages";
import { TonePill } from "@/modules/routines/liquid-parts";
import { daysUntil, fmt, formatDay, useTrip } from "@/modules/travel/model";
import { SettingsSheet } from "@/modules/travel/parts";
import {
  BookingsSection,
  BudgetSection,
  ItinerarySection,
  JournalSection,
  PrepSection,
} from "@/modules/travel/sections";
import { useTheme } from "@/theme/theme";
import { ChipGroup } from "@/ui/chips";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";

const TABS = ["itinerary", "prep", "bookings", "budget", "journal"] as const;
type Tab = (typeof TABS)[number];

/** Un voyage : en-tête (dates, réglages), puis une partie à la fois. */
export default function TripScreen() {
  const t = useTravelT();
  const { colors } = useTheme();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data, isPending, isError, refetch, isRefetching } = useTrip(tripId);
  const [picked, setPicked] = useState<Tab | null>(null);
  const [settings, setSettings] = useState(false);
  const trip = data?.trip;
  const tab: Tab = picked ?? (trip?.phase === "DONE" ? "journal" : "itinerary");

  return (
    <Page
      backLabel={t.trip.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      aside={
        trip && data ? (
          <TonePill
            color={colors.trip}
            label={
              trip.phase === "UPCOMING" && trip.startDate
                ? fmt(t.countdown, {
                    count: daysUntil(trip.startDate, data.today),
                  })
                : t.phase[trip.phase]
            }
          />
        ) : null
      }
    >
      {isPending ? (
        <>
          <Skeleton width="70%" height={36} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={4} />
        </>
      ) : isError || !trip || !data ? (
        <Text className="text-base text-muted">{t.itinerary.failed}</Text>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          <View className="gap-1.5">
            <Text className="font-display text-[32px] leading-10 tracking-tight text-fg">
              {trip.title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.trip.settings}
              onPress={() => setSettings(true)}
              className="flex-row items-center gap-2 self-start"
            >
              {trip.startDate || trip.period ? (
                <Text className="text-base text-soft">
                  {trip.startDate
                    ? fmt(t.dates, {
                        start: formatDay(trip.startDate),
                        end: formatDay(trip.endDate ?? trip.startDate),
                      })
                    : trip.period}
                </Text>
              ) : null}
              <Text
                className="text-sm font-semibold"
                style={{ color: colors.trip }}
              >
                {t.trip.settings}
              </Text>
            </Pressable>
            {trip.notes ? (
              <Text className="mt-1 text-sm leading-5 text-muted">
                {trip.notes}
              </Text>
            ) : null}
          </View>

          <ChipGroup
            linked
            options={TABS.map((value) => ({
              value,
              label: t.trip.tabs[value],
            }))}
            value={[tab]}
            onChange={(next) => next[0] && setPicked(next[0] as Tab)}
          />

          {tab === "itinerary" ? (
            <ItinerarySection data={data} />
          ) : tab === "prep" ? (
            <PrepSection data={data} />
          ) : tab === "bookings" ? (
            <BookingsSection data={data} />
          ) : tab === "budget" ? (
            <BudgetSection data={data} />
          ) : (
            <JournalSection data={data} />
          )}

          {settings ? (
            <SettingsSheet
              open
              onClose={() => setSettings(false)}
              trip={trip}
            />
          ) : null}
        </Animated.View>
      )}
    </Page>
  );
}

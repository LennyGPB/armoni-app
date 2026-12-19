import { Hero } from "@/ui/hero";
import { ThreadList } from "@/ui/thread-list";
import { LiquidButton } from "@/ui/liquid-button";
import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useTravelT } from "@/i18n/travel-messages";
import { useTravelOwnT } from "@/i18n/travel-own-messages";
import { LinkedBlocks, TonePill } from "@/modules/routines/liquid-parts";
import { Gauge } from "@/modules/travel/parts";
import {
  daysUntil,
  fmt,
  formatDay,
  useTravel,
  type TripSummary,
} from "@/modules/travel/model";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import {
  ArrowRightIcon,
  ListIcon,
  PlaneIcon,
  PlusIcon,
  SunIcon,
} from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

const open = (id: string) => router.push(`/travel/${id}` as Href);

/** Voyage : le prochain voyage en grand, les idées, les voyages passés. */
export default function TravelScreen() {
  const t = useTravelT();
  const own = useTravelOwnT();
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useTravel();

  const range = (trip: TripSummary) =>
    trip.startDate
      ? fmt(t.dates, {
          start: formatDay(trip.startDate, { day: "numeric", month: "short" }),
          end: formatDay(trip.endDate ?? trip.startDate, {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        })
      : (trip.period ?? "");

  return (
    <Page
      title={t.title}
      backLabel={t.trip.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={
        data ? (
          <View className="gap-3">
            <Button
              label={own.create}
              variant="secondary"
              icon={<PlusIcon size={18} color={colors.fg} />}
              onPress={() => router.push("/travel/edit" as Href)}
            />
            <LiquidButton
              label={t.page.find}
              onPress={() => router.push("/travel/new" as Href)}
            />
          </View>
        ) : null
      }
    >
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </>
      ) : isError || !data ? (
        <Text className="text-base text-muted">{t.assistant.failed}</Text>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-8">
          {data.next ? (
            <ToneBlock
              tone="trip"
              icon={PlaneIcon}
              title={t.page.next}
              aside={
                <TonePill
                  color={colors.trip}
                  label={
                    data.next.phase === "ONGOING"
                      ? t.phase.ONGOING
                      : fmt(t.countdown, {
                          count: daysUntil(
                            data.next.startDate ?? data.today,
                            data.today,
                          ),
                        })
                  }
                />
              }
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={fmt(t.page.open, { name: data.next.title })}
                onPress={() => open(data.next!.id)}
                className="gap-5 pb-1"
              >
                <View className="gap-1">
                  <Text className="font-display text-[32px] leading-10 tracking-tight text-fg">
                    {data.next.title}
                  </Text>
                  <Text className="text-base text-soft">
                    {range(data.next)}
                  </Text>
                </View>
                <Gauge
                  value={data.next.preparation}
                  label={t.page.prep}
                  color={colors.trip}
                />
              </Pressable>
            </ToneBlock>
          ) : data.count === 0 ? (
            <Hero
              tone="trip"
              icon={PlaneIcon}
              title={t.empty.title}
              body={t.empty.body}
            />
          ) : null}

          <LinkedBlocks>
            {(
              [
                { key: "ideas", list: data.ideas, icon: SunIcon },
                { key: "past", list: data.past, icon: ListIcon },
              ] as const
            ).map(({ key, list, icon }) =>
              list.length > 0 ? (
                <ToneBlock
                  key={key}
                  tone="trip"
                  icon={icon}
                  title={t.page[key]}
                  aside={
                    <TonePill label={String(list.length)} color={colors.trip} />
                  }
                >
                  <ThreadList
                    color={colors.trip}
                    items={list.map((trip) => ({
                      key: trip.id,
                      outline: trip.phase !== "DONE",
                      accessibilityLabel: fmt(t.page.open, {
                        name: trip.title,
                      }),
                      onPress: () => open(trip.id),
                      content: (
                        <View>
                          <Text
                            className="font-display text-lg leading-6 tracking-tight text-fg"
                            numberOfLines={1}
                          >
                            {trip.title}
                          </Text>
                          <Text
                            className="text-sm text-muted"
                            numberOfLines={1}
                          >
                            {range(trip) || t.phase[trip.phase]}
                          </Text>
                        </View>
                      ),
                      aside: <ArrowRightIcon size={16} color={colors.muted} />,
                    }))}
                  />
                </ToneBlock>
              ) : null,
            )}
          </LinkedBlocks>

          {/* Place du deuxième bouton du pied (la page ne compte que le principal). */}
          <View className="h-9" />
        </Animated.View>
      )}
    </Page>
  );
}

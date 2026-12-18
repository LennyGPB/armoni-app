import { Hero } from "@/ui/hero";
import { ThreadList } from "@/ui/thread-list";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useSportT } from "@/i18n/sport-messages";
import { rpcOk } from "@/lib/rpc";
import {
  fmt,
  formatDay,
  useHistory,
  useSportMutation,
  type HistoryEntry,
} from "@/modules/sport/model";
import { LinkedBlocks } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { CloseIcon, DumbbellIcon, ListIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Regroupe les séances par mois (`YYYY-MM`), dans l'ordre reçu. */
function byMonth(entries: HistoryEntry[]) {
  const groups: { month: string; entries: HistoryEntry[] }[] = [];
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    const last = groups.at(-1);
    if (last?.month === month) last.entries.push(entry);
    else groups.push({ month, entries: [entry] });
  }
  return groups;
}

/** Historique des séances, supprimables (notées par erreur). */
export default function HistoryScreen() {
  const t = useSportT();
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useHistory();
  const remove = useSportMutation((id: string) =>
    rpcOk("sport", "deleteWorkoutAction", id),
  );
  // Suppression optimiste : la ligne disparaît tout de suite.
  const [removed, setRemoved] = useState<string[]>([]);
  const entries = (data?.entries ?? []).filter((e) => !removed.includes(e.id));

  return (
    <Page
      title={t.history.title}
      backLabel={t.history.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {isPending ? (
        <>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </>
      ) : isError ? (
        <Text className="text-base text-muted">{t.session.error}</Text>
      ) : entries.length === 0 ? (
        <Hero tone="sport" icon={DumbbellIcon} title={t.history.empty} />
      ) : (
        <Animated.View entering={FadeInDown.duration(300)}>
          <LinkedBlocks>
            {byMonth(entries).map((group) => (
              <ToneBlock
                key={group.month}
                tone="sport"
                icon={ListIcon}
                title={formatDay(`${group.month}-15`, {
                  month: "long",
                  year: "numeric",
                })}
              >
                <ThreadList
                  color={colors.sport}
                  items={group.entries.map((entry) => ({
                    key: entry.id,
                    outline: entry.kind !== "PLANNED",
                    content: (
                      <View className="gap-0.5">
                        <Text
                          className="font-medium text-base text-fg"
                          numberOfLines={1}
                        >
                          {entry.title}
                        </Text>
                        <Text className="text-xs text-muted" numberOfLines={1}>
                          {[
                            formatDay(entry.date, {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                            }),
                            entry.kind === "PLANNED"
                              ? t.history.planned
                              : t.history.free,
                            entry.durationMin
                              ? fmt(t.history.minutes, {
                                  count: entry.durationMin,
                                })
                              : null,
                            entry.distanceKm
                              ? fmt(t.history.km, { value: entry.distanceKm })
                              : null,
                            entry.sets
                              ? fmt(t.history.sets, { count: entry.sets })
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </View>
                    ),
                    aside: (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t.history.delete}
                        hitSlop={8}
                        onPress={() => {
                          setRemoved((ids) => [...ids, entry.id]);
                          remove.mutate(entry.id, {
                            onError: () =>
                              setRemoved((ids) =>
                                ids.filter((id) => id !== entry.id),
                              ),
                          });
                        }}
                        className="size-9 items-center justify-center rounded-full"
                      >
                        <CloseIcon size={18} color={colors.muted} />
                      </Pressable>
                    ),
                  }))}
                />
              </ToneBlock>
            ))}
          </LinkedBlocks>
        </Animated.View>
      )}
    </Page>
  );
}

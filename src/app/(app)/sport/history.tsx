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
import { Drop, LinkedBlocks } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { CloseIcon, ListIcon } from "@/ui/icons";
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
        <Text className="rounded-4xl border border-fg/12 px-5 py-4 text-sm text-muted">
          {t.history.empty}
        </Text>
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
                {group.entries.map((entry, i) => (
                  <View
                    key={entry.id}
                    className={`flex-row items-center gap-4 py-2.5 ${i > 0 ? "border-t border-fg/8" : ""}`}
                  >
                    <Drop
                      size={12}
                      color={
                        entry.kind === "PLANNED"
                          ? colors.sport
                          : `${colors.sport}73`
                      }
                    />
                    <View className="flex-1 gap-0.5">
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
                  </View>
                ))}
              </ToneBlock>
            ))}
          </LinkedBlocks>
        </Animated.View>
      )}
    </Page>
  );
}

import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { fmt, useDumps, type DumpEntry } from "@/brain/model";
import { BUBBLE_SM, Chip, moduleTone } from "@/dump/chip";
import { useDumpT } from "@/dump/model";
import { deviceLocale } from "@/i18n";
import { useBrainT } from "@/i18n/brain-messages";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

/** Historique : tout ce qui a été confié, et ce qui a été rangé. */
export default function DumpsScreen() {
  const t = useBrainT();
  const { data, isPending, isError, refetch, isRefetching } = useDumps();
  return (
    <Page
      title={t.dumps.title}
      backLabel={t.brain.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {isPending ? (
        <>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </>
      ) : isError ? (
        <Text className="text-base text-muted">{t.brain.errors.generic}</Text>
      ) : data.dumps.length === 0 ? (
        <View className="border border-fg/8 bg-surface p-6" style={BUBBLE_SM}>
          <Text className="text-base text-soft">{t.dumps.empty}</Text>
        </View>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-3">
          {data.dumps.map((dump) => (
            <DumpCard key={dump.id} dump={dump} />
          ))}
        </Animated.View>
      )}
    </Page>
  );
}

const when = () =>
  new Intl.DateTimeFormat(deviceLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

const STATUS_TONE = {
  PENDING: "accent",
  CONFIRMED: "routine",
  CANCELLED: "neutral",
  FAILED: "sport",
} as const;

function DumpCard({ dump }: { dump: DumpEntry }) {
  const t = useBrainT().dumps;
  const td = useDumpT();
  const modules = td.moduleNames as Record<string, string>;
  return (
    <View className="gap-3 border border-fg/8 bg-surface p-4" style={BUBBLE_SM}>
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-xs capitalize text-muted">
          {when().format(new Date(dump.createdAt))}
        </Text>
        <Chip label={t.status[dump.status]} tone={STATUS_TONE[dump.status]} />
      </View>
      <Text className="text-base leading-6 text-fg" numberOfLines={6}>
        {dump.input}
      </Text>
      {dump.items.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs text-muted">
            {fmt(t.items, { count: dump.items.length })}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {dump.items.map((item) => (
              <Chip
                key={item.id}
                tone={moduleTone(item.module)}
                label={`${modules[item.module] ?? td.general} · ${item.title}`}
              />
            ))}
          </View>
        </View>
      ) : dump.status !== "FAILED" ? (
        <Text className="text-xs text-muted">
          {fmt(t.proposed, { count: dump.proposed })}
        </Text>
      ) : null}
    </View>
  );
}

import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { fmt, useDumps, type DumpEntry } from "@/brain/model";
import { useDumpT } from "@/dump/model";
import { deviceLocale } from "@/i18n";
import { useBrainT } from "@/i18n/brain-messages";
import { Pill } from "@/ui/check-row";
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
        <Text className="text-base text-soft">{t.dumps.empty}</Text>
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

function DumpCard({ dump }: { dump: DumpEntry }) {
  const t = useBrainT().dumps;
  const modules = useDumpT().moduleNames as Record<string, string>;
  return (
    <View className="gap-3 rounded-3xl border border-fg/10 bg-surface p-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-xs capitalize text-muted">
          {when().format(new Date(dump.createdAt))}
        </Text>
        <Pill
          label={t.status[dump.status]}
          tone={dump.status === "FAILED" ? "danger" : undefined}
        />
      </View>
      <Text className="text-base leading-6 text-fg" numberOfLines={6}>
        {dump.input}
      </Text>
      {dump.items.length > 0 ? (
        <View className="gap-1">
          {dump.items.map((item) => (
            <Text key={item.id} className="text-sm text-soft" numberOfLines={1}>
              <Text className="text-accent">
                {modules[item.module] ?? item.module}
              </Text>
              {"  "}
              {item.title}
            </Text>
          ))}
        </View>
      ) : (
        <Text className="text-xs text-muted">
          {dump.status === "PENDING"
            ? fmt(t.proposed, { count: dump.proposed })
            : fmt(t.items, { count: 0 })}
        </Text>
      )}
    </View>
  );
}

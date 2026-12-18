import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useBudgetT } from "@/i18n/budget-messages";
import { Figure, Muted } from "@/modules/budget/components";
import {
  fmt,
  money,
  monthLabel,
  useMonthSummary,
} from "@/modules/budget/model";
import { LinkedBlocks } from "@/modules/routines/liquid-parts";
import { BubbleIcon } from "@/ui/bubble-icon";
import { ChartIcon, WalletIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Résumé du mois : chiffres calculés + quelques phrases rédigées par l'IA à partir d'eux seuls. */
export default function MonthScreen() {
  const t = useBudgetT();
  const s = t.budget.summary;
  const { month } = useLocalSearchParams<{ month: string }>();
  const { data, isPending, isError, refetch, isRefetching } =
    useMonthSummary(month);
  const label = monthLabel(month);
  const title = fmt(s.title, { month: label });

  return (
    <Page
      title={title.charAt(0).toUpperCase() + title.slice(1)}
      backLabel={s.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {isPending ? (
        <>
          <View className="flex-row items-center gap-4 rounded-4xl border border-fg/12 p-5">
            <Skeleton width={40} height={40} radius={20} />
            <View className="flex-1 gap-2">
              <Skeleton height={14} />
              <Skeleton height={14} width="70%" />
            </View>
          </View>
          <SkeletonCard lines={3} />
        </>
      ) : isError || !data ? (
        <Muted>{s.noText}</Muted>
      ) : data.expenseCount === 0 ? (
        <Muted>{s.noData}</Muted>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)}>
          <LinkedBlocks>
            <View className="flex-row items-start gap-4 rounded-4xl border border-fg/12 p-5">
              <BubbleIcon tone="budget" icon={WalletIcon} size={48} />
              <Text className="flex-1 font-display text-lg leading-7 text-fg">
                {data.text ?? s.noText}
              </Text>
            </View>
            <ToneBlock tone="budget" icon={WalletIcon} title={s.total}>
              <Text className="font-display text-5xl leading-[56px] tracking-tight text-fg">
                {money(data.total, data.currency)}
              </Text>
              <View className="flex-row gap-2">
                <Figure
                  value={money(data.previousTotal, data.currency)}
                  label={s.previous}
                />
                <Figure value={String(data.expenseCount)} label={s.count} />
              </View>
              {data.biggest ? (
                <View className="flex-row">
                  <Figure
                    value={money(data.biggest.amount, data.currency)}
                    label={`${s.biggest} · ${data.biggest.label}`}
                  />
                </View>
              ) : null}
            </ToneBlock>
            {data.categories.length > 0 ? (
              <ToneBlock
                tone="budget"
                icon={ChartIcon}
                title={t.budget.categories.title}
              >
                {data.categories.map((c, i) => (
                  <View
                    key={c.name}
                    className={`flex-row items-baseline justify-between gap-3 py-2.5 ${i > 0 ? "border-t border-fg/8" : ""}`}
                  >
                    <Text className="font-medium text-sm text-fg">
                      {c.name}
                    </Text>
                    <Text className="text-sm text-soft">
                      {`${money(c.amount, data.currency)} · ${c.sharePercent} %`}
                    </Text>
                  </View>
                ))}
              </ToneBlock>
            ) : null}
          </LinkedBlocks>
        </Animated.View>
      )}
    </Page>
  );
}

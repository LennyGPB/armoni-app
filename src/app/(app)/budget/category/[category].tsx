import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useBudgetT } from "@/i18n/budget-messages";
import { ExpenseRow, Muted } from "@/modules/budget/components";
import {
  BUDGET_CATEGORIES,
  dayLabel,
  money,
  useBudgetCategory,
} from "@/modules/budget/model";
import {
  ExpenseSheet,
  toDraft,
  type ExpenseDraft,
} from "@/modules/budget/sheets";
import { LinkedBlocks } from "@/modules/routines/liquid-parts";
import { ListIcon, WalletIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Détail d'une catégorie : total du mois et ses dépenses. */
export default function CategoryScreen() {
  const t = useBudgetT();
  const { category: raw } = useLocalSearchParams<{ category: string }>();
  const category = BUDGET_CATEGORIES.find((c) => c === raw);
  const { data, isPending, isError, refetch, isRefetching } = useBudgetCategory(
    category ?? "other",
  );
  const [editing, setEditing] = useState<ExpenseDraft | null>(null);

  return (
    <Page
      title={category ? t.categories[category] : undefined}
      backLabel={t.budget.category.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {!category ? (
        <Muted>{t.budget.category.empty}</Muted>
      ) : isPending ? (
        <>
          <SkeletonCard lines={1} />
          <SkeletonCard lines={4} />
        </>
      ) : isError || !data ? (
        <Muted>{t.budget.sheet.error}</Muted>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)}>
          <LinkedBlocks>
            <ToneBlock
              tone="budget"
              icon={WalletIcon}
              title={t.budget.category.total}
            >
              <Text className="font-display text-5xl leading-[56px] tracking-tight text-fg">
                {money(data.total, data.currency)}
              </Text>
            </ToneBlock>
            <ToneBlock
              tone="budget"
              icon={ListIcon}
              title={t.budget.expenses.title}
            >
              {data.expenses.length === 0 ? (
                <Muted>{t.budget.category.empty}</Muted>
              ) : (
                data.expenses.map((e, i) => (
                  <View
                    key={e.id}
                    className={i > 0 ? "border-t border-fg/8" : ""}
                  >
                    <ExpenseRow
                      expense={e}
                      currency={data.currency}
                      detail={dayLabel(e.date)}
                      onPress={() => setEditing(toDraft(e))}
                    />
                  </View>
                ))
              )}
            </ToneBlock>
          </LinkedBlocks>
        </Animated.View>
      )}
      {data && editing ? (
        <ExpenseSheet
          initial={editing}
          today={data.today}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Page>
  );
}

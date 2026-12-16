import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { useBudgetT } from "@/i18n/budget-messages";
import { useBudgetPlanT } from "@/i18n/budget-plan-messages";
import { api } from "@/lib/api";
import { rpcOk } from "@/lib/rpc";
import { ExpenseRow, Gauge, Muted } from "@/modules/budget/components";
import {
  fmt,
  money,
  useBudgetMutation,
  useBudgetPlan,
  type BudgetPlan,
} from "@/modules/budget/model";
import { IncomeSheet, PurchaseSheet } from "@/modules/budget/plan-sheets";
import {
  ExpenseSheet,
  SubscriptionSheet,
  toDraft,
  type ExpenseDraft,
} from "@/modules/budget/sheets";
import { useTheme } from "@/theme/theme";
import { CheckRow, Pill } from "@/ui/check-row";
import { ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { ArrowRightIcon, CloseIcon, PlusIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

const TABS = ["subscriptions", "purchases", "incomes"] as const;
type Tab = (typeof TABS)[number];

type Sheet =
  | { kind: "subscription" }
  | { kind: "purchase" }
  | { kind: "income" }
  | { kind: "expense"; draft: ExpenseDraft };

/**
 * Budget du mois : trois pages (abonnements, achats prévus + dernières dépenses, revenus)
 * et, en bas, le solde prévu en fin de mois et le disponible maintenant.
 * Enveloppes, épargne et répartition : écran « Plus » (budget/more).
 */
export default function BudgetScreen() {
  const t = useBudgetPlanT();
  const tb = useBudgetT();
  const { data, isPending, isError, refetch, isRefetching } = useBudgetPlan();
  const [tab, setTab] = useState<Tab>("subscriptions");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const close = () => setSheet(null);

  return (
    <Page
      title={tb.budget.title}
      backLabel={tb.budget.summary.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={data ? <Balance data={data} /> : null}
    >
      <ChipGroup
        options={TABS.map((key) => ({ value: key, label: t.tabs[key] }))}
        value={[tab]}
        linked
        onChange={([next]) => {
          const picked = TABS.find((k) => k === next);
          if (picked) setTab(picked);
        }}
      />
      {isPending ? (
        <>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={4} />
        </>
      ) : isError || !data ? (
        <Muted>{t.sheet.error}</Muted>
      ) : (
        <Animated.View
          key={tab}
          entering={FadeIn.duration(200)}
          className="gap-5"
        >
          {tab === "subscriptions" ? (
            <Subscriptions
              data={data}
              onAdd={() => setSheet({ kind: "subscription" })}
            />
          ) : tab === "purchases" ? (
            <Purchases
              data={data}
              onAdd={() => setSheet({ kind: "purchase" })}
              onExpense={(draft) => setSheet({ kind: "expense", draft })}
            />
          ) : (
            <Incomes data={data} onAdd={() => setSheet({ kind: "income" })} />
          )}
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/budget/more" as Href)}
            className="flex-row items-center gap-2 self-start py-2"
          >
            <Text className="text-[15px] font-semibold text-muted">
              {t.more}
            </Text>
            <ArrowRightIcon size={16} color="#8f8f8f" />
          </Pressable>
          {/* Place pour la carte du bas. */}
          <View className="h-24" />
        </Animated.View>
      )}

      {data && sheet?.kind === "subscription" ? (
        <SubscriptionSheet currency={data.currency} onClose={close} />
      ) : null}
      {sheet?.kind === "purchase" ? <PurchaseSheet onClose={close} /> : null}
      {sheet?.kind === "income" ? <IncomeSheet onClose={close} /> : null}
      {data && sheet?.kind === "expense" ? (
        <ExpenseSheet
          initial={sheet.draft}
          today={data.today}
          onClose={close}
        />
      ) : null}
    </Page>
  );
}

/** Carte du bas : solde prévu (fin du mois) et disponible (maintenant). */
function Balance({ data }: { data: BudgetPlan }) {
  const t = useBudgetPlanT();
  const { colors } = useTheme();
  const figure = (value: number, label: string, hint: string) => {
    const negative = value < 0;
    return (
      <View className="flex-1 gap-1 px-5 py-4">
        <View className="flex-row items-center gap-2">
          {/* Petit blob : vert, rouge si le montant passe sous zéro. */}
          <Entity
            size={14}
            fixed
            gradient={
              negative
                ? [colors.danger, colors.danger, colors.danger]
                : undefined
            }
          />
          <Text className="text-sm font-semibold text-soft">{label}</Text>
        </View>
        <Text
          className="font-display text-3xl"
          style={{ color: negative ? colors.danger : colors.fg }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {money(value, data.currency)}
        </Text>
        <Text className="text-xs text-muted">{hint}</Text>
      </View>
    );
  };
  return (
    <View
      className="flex-row overflow-hidden rounded-4xl border border-fg/8"
      style={{ backgroundColor: colors.surface }}
    >
      {figure(data.totals.forecast, t.forecast, t.forecastHint)}
      <View className="my-4 w-px bg-fg/12" />
      {figure(data.totals.available, t.available, t.availableHint)}
    </View>
  );
}

/** Ligne d'ajout discrète en bas d'une liste. */
function AddRow({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 py-2"
    >
      <View
        className="size-7 items-center justify-center rounded-full"
        style={{ backgroundColor: `${colors.accent}1f` }}
      >
        <PlusIcon size={16} color={colors.accent} strokeWidth={2.4} />
      </View>
      <Text className="text-base font-semibold text-accent">{label}</Text>
    </Pressable>
  );
}

function RemoveButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      onPress={onPress}
      className="pl-2"
    >
      <CloseIcon size={16} color={colors.muted} />
    </Pressable>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <View className="gap-1 rounded-4xl border border-fg/12 bg-bg/60 p-5">
      {children}
    </View>
  );
}

function Subscriptions({
  data,
  onAdd,
}: {
  data: BudgetPlan;
  onAdd: () => void;
}) {
  const t = useBudgetPlanT();
  const { colors } = useTheme();
  const { subsTotal, subsPaid, subsLeft } = data.totals;
  const ratio = subsTotal > 0 ? subsPaid / subsTotal : 0;
  const toggle = useBudgetMutation((v: { id: string; paid: boolean }) =>
    api(`/budget/subscriptions/${v.id}/paid`, {
      method: "POST",
      body: { paid: v.paid },
    }),
  );
  const stop = useBudgetMutation((id: string) =>
    rpcOk("budget", "stopSubscription", id),
  );
  return (
    <>
      <Card>
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold uppercase tracking-wide text-muted">
            {t.left}
          </Text>
          {subsTotal > 0 ? (
            <Pill label={`${Math.round(ratio * 100)} %`} />
          ) : null}
        </View>
        <Text className="font-display text-4xl text-fg">
          {money(subsLeft, data.currency)}
        </Text>
        <Text className="pb-2 text-sm text-muted">
          {fmt(t.paidOf, {
            paid: money(subsPaid, data.currency),
            total: money(subsTotal, data.currency),
          })}
        </Text>
        <Gauge ratio={ratio} height={8} />
      </Card>
      <Card>
        {data.subscriptions.length === 0 ? (
          <Muted>{t.noSubscriptions}</Muted>
        ) : (
          data.subscriptions.map((s) => (
            <View key={s.id} className="flex-row items-center">
              <View className="flex-1">
                <CheckRow
                  title={s.name}
                  done={s.paid}
                  color={colors.accent}
                  label={fmt(t.markPaid, { name: s.name })}
                  onToggle={
                    s.paid && s.locked
                      ? undefined
                      : () => toggle.mutate({ id: s.id, paid: !s.paid })
                  }
                  pills={
                    <Text className="text-base font-semibold text-soft">
                      {money(s.amountMinor, s.currency)}
                    </Text>
                  }
                />
              </View>
              <RemoveButton
                label={fmt(t.stop, { name: s.name })}
                onPress={() => stop.mutate(s.id)}
              />
            </View>
          ))
        )}
        <AddRow label={t.addSubscription} onPress={onAdd} />
      </Card>
    </>
  );
}

function Purchases({
  data,
  onAdd,
  onExpense,
}: {
  data: BudgetPlan;
  onAdd: () => void;
  onExpense: (draft: ExpenseDraft) => void;
}) {
  const t = useBudgetPlanT();
  const { colors } = useTheme();
  const [confirm, setConfirm] = useState(false);
  const check = useBudgetMutation((v: { id: string; checked: boolean }) =>
    api(`/budget/purchases/${v.id}`, {
      method: "PATCH",
      body: { checked: v.checked },
    }),
  );
  const remove = useBudgetMutation((id: string) =>
    api(`/budget/purchases/${id}`, { method: "DELETE" }),
  );
  const reset = useBudgetMutation(() =>
    api("/budget/purchases/reset", { method: "POST" }),
  );
  return (
    <>
      <Card>
        <View className="flex-row items-center justify-between pb-1">
          <Text className="font-display text-xl text-fg">{t.planned}</Text>
          {data.purchases.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => {
                if (!confirm) return setConfirm(true);
                setConfirm(false);
                reset.mutate(undefined);
              }}
            >
              <Text
                className={`text-sm font-semibold ${confirm ? "text-danger" : "text-muted"}`}
              >
                {confirm ? t.resetConfirm : t.reset}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Text className="pb-1 text-sm text-muted">{t.plannedHint}</Text>
        {data.purchases.length === 0 ? (
          <Muted>{t.noPurchases}</Muted>
        ) : (
          data.purchases.map((p) => (
            <View key={p.id} className="flex-row items-center">
              <View className="flex-1">
                <CheckRow
                  title={p.label}
                  done={p.checked}
                  color={colors.accent}
                  label={p.label}
                  onToggle={() =>
                    check.mutate({ id: p.id, checked: !p.checked })
                  }
                  pills={
                    <Text className="text-base font-semibold text-soft">
                      {money(p.amountMinor, data.currency)}
                    </Text>
                  }
                />
              </View>
              <RemoveButton
                label={fmt(t.remove, { name: p.label })}
                onPress={() => remove.mutate(p.id)}
              />
            </View>
          ))
        )}
        <AddRow label={t.addPurchase} onPress={onAdd} />
      </Card>

      <Card>
        <Text className="pb-1 font-display text-xl text-fg">{t.recent}</Text>
        {data.expenses.length === 0 ? (
          <Muted>{t.noExpenses}</Muted>
        ) : (
          data.expenses.map((e) => (
            <ExpenseRow
              key={e.id}
              expense={e}
              currency={data.currency}
              onPress={() => onExpense(toDraft(e))}
            />
          ))
        )}
        <AddRow
          label={t.addExpense}
          onPress={() =>
            onExpense({
              kind: "EXPENSE",
              amount: "",
              currency: data.currency,
              category: "other",
              label: "",
              date: data.today,
            })
          }
        />
      </Card>
    </>
  );
}

function Incomes({ data, onAdd }: { data: BudgetPlan; onAdd: () => void }) {
  const t = useBudgetPlanT();
  const remove = useBudgetMutation((id: string) =>
    api(`/budget/incomes/${id}`, { method: "DELETE" }),
  );
  return (
    <Card>
      {data.incomes.length === 0 ? (
        <Muted>{t.noIncomes}</Muted>
      ) : (
        data.incomes.map((i) => (
          <View key={i.id} className="flex-row items-center gap-3 py-2">
            <View className="flex-1 gap-0.5">
              <Text className="text-base text-fg" numberOfLines={1}>
                {i.label}
              </Text>
              <Text className="text-sm text-muted">
                {fmt(i.recurring ? t.monthly : t.once, { day: i.dayOfMonth })}
                {i.received ? ` · ${t.received}` : ""}
              </Text>
            </View>
            <Text className="text-base font-semibold text-accent">
              {money(i.amountMinor, data.currency)}
            </Text>
            <RemoveButton
              label={fmt(t.remove, { name: i.label })}
              onPress={() => remove.mutate(i.id)}
            />
          </View>
        ))
      )}
      <AddRow label={t.addIncome} onPress={onAdd} />
    </Card>
  );
}

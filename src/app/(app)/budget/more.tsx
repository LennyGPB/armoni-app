import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useBudgetT } from "@/i18n/budget-messages";
import { rpcOk } from "@/lib/rpc";
import {
  ExpenseRow,
  Gauge,
  Muted,
  TextAction,
} from "@/modules/budget/components";
import {
  BUDGET_PERIODS,
  dayLabel,
  fmt,
  minorToInput,
  money,
  useBudget,
  useBudgetMutation,
  type BudgetCategory,
  type BudgetPage,
  type BudgetPeriod,
  type ExpenseView,
} from "@/modules/budget/model";
import {
  DepositSheet,
  EnvelopeSheet,
  ExpenseSheet,
  GoalSheet,
  SubscriptionSheet,
  toDraft,
  type ExpenseDraft,
} from "@/modules/budget/sheets";
import { LinkedBlocks, LiquidTube } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ChipGroup } from "@/ui/chips";
import {
  ArrowRightIcon,
  BoltIcon,
  ChartIcon,
  CloseIcon,
  LeafIcon,
  ListIcon,
  PlusIcon,
  RepeatIcon,
  WalletIcon,
} from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

type Sheet =
  | { kind: "expense"; draft: ExpenseDraft }
  | {
      kind: "envelope";
      initial: {
        id?: string;
        period: BudgetPeriod;
        category: BudgetCategory | null;
        amount: string;
      };
    }
  | {
      kind: "goal";
      initial: { id?: string; name: string; target: string; deadline: string };
    }
  | { kind: "deposit"; goalId: string; name: string }
  | { kind: "subscription" };

type Open = (sheet: Sheet) => void;

/**
 * Budget : la semaine ou le mois (dépensé, enveloppe), où part l'argent, dernières dépenses,
 * épargne, abonnements. Ajout d'une dépense en bas.
 */
export default function BudgetMoreScreen() {
  const t = useBudgetT();
  const { colors } = useTheme();
  const [period, setPeriod] = useState<BudgetPeriod>("WEEK");
  const { data, isPending, isError, refetch, isRefetching } = useBudget(period);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const close = () => setSheet(null);

  return (
    <Page
      title={t.budget.title}
      backLabel={t.budget.summary.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={
        data ? (
          <Button
            label={t.budget.expenses.add}
            icon={<PlusIcon size={18} color={colors.onAccent} />}
            onPress={() =>
              setSheet({
                kind: "expense",
                draft: {
                  kind: "EXPENSE",
                  amount: "",
                  currency: data.mainCurrency,
                  category: "other",
                  label: "",
                  date: data.today,
                },
              })
            }
          />
        ) : null
      }
    >
      <ChipGroup
        linked
        options={BUDGET_PERIODS.map((p) => ({
          value: p,
          label: t.budget.period[p],
        }))}
        value={[period]}
        onChange={(v) => {
          const next = BUDGET_PERIODS.find((p) => p === v[0]);
          if (next) setPeriod(next);
        }}
      />
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </>
      ) : isError || !data ? (
        <Muted>{t.budget.sheet.error}</Muted>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          <LinkedBlocks>
            <Hero data={data} open={setSheet} />
            {data.suggestions.length > 0 ? <Suggestions data={data} /> : null}
            <Categories data={data} />
            <Expenses data={data} open={setSheet} />
            <Goals data={data} open={setSheet} />
            <Subscriptions data={data} open={setSheet} />
          </LinkedBlocks>
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              router.push(`/budget/month/${data.today.slice(0, 7)}` as Href)
            }
            className="flex-row items-center gap-2 self-start py-2"
          >
            <Text className="font-medium text-sm text-muted">
              {t.budget.summary.link}
            </Text>
            <ArrowRightIcon size={16} color={colors.muted} />
          </Pressable>
        </Animated.View>
      )}

      {data && sheet?.kind === "expense" ? (
        <ExpenseSheet
          initial={sheet.draft}
          today={data.today}
          onClose={close}
        />
      ) : null}
      {sheet?.kind === "envelope" ? (
        <EnvelopeSheet initial={sheet.initial} onClose={close} />
      ) : null}
      {data && sheet?.kind === "goal" ? (
        <GoalSheet initial={sheet.initial} today={data.today} onClose={close} />
      ) : null}
      {sheet?.kind === "deposit" ? (
        <DepositSheet goalId={sheet.goalId} name={sheet.name} onClose={close} />
      ) : null}
      {data && sheet?.kind === "subscription" ? (
        <SubscriptionSheet currency={data.mainCurrency} onClose={close} />
      ) : null}
    </Page>
  );
}

function Hero({ data, open }: { data: BudgetPage; open: Open }) {
  const t = useBudgetT();
  const h = t.budget.hero;
  const { colors } = useTheme();
  const m = (minor: number) => money(minor, data.mainCurrency);
  const env = data.envelope;
  return (
    <ToneBlock tone="budget" icon={WalletIcon} title={h.spent}>
      <View className="gap-1">
        <View className="flex-row flex-wrap items-baseline gap-x-2">
          <Text className="font-display text-5xl leading-[56px] tracking-tight text-fg">
            {m(data.totals.total)}
          </Text>
          {env ? (
            <Text className="text-base text-soft">
              {fmt(h.of, { amount: m(env.status.amount) })}
            </Text>
          ) : null}
        </View>
        {data.change !== null ? (
          <Text className="text-sm text-muted">
            {fmt(h.change, {
              value: data.change > 0 ? `+${data.change}` : data.change,
              period: data.period,
            })}
          </Text>
        ) : null}
      </View>
      {env ? (
        <View className="gap-3 pt-2">
          <LiquidTube
            percent={env.status.ratio * 100}
            color={colors.budget}
            label={h.gauge}
          />
          <Text
            className={`text-sm font-medium ${env.status.level === "over" ? "text-danger" : "text-soft"}`}
          >
            {env.status.left >= 0
              ? fmt(h.left, { amount: m(env.status.left) })
              : fmt(h.over, { amount: m(-env.status.left) })}
          </Text>
          {env.status.level !== "ok" ? (
            <Text className="rounded-2xl bg-budget/10 px-4 py-3 text-sm text-soft">
              {env.status.level === "over" ? h.overHint : h.warning}
            </Text>
          ) : null}
        </View>
      ) : (
        <Text className="text-sm text-muted">{h.noEnvelope}</Text>
      )}
      <TextAction
        label={env ? h.editEnvelope : h.setEnvelope}
        onPress={() =>
          open({
            kind: "envelope",
            initial: {
              id: env?.id,
              period: env?.period ?? data.period,
              category: null,
              amount: env ? minorToInput(env.status.amount) : "",
            },
          })
        }
      />
    </ToneBlock>
  );
}

function Suggestions({ data }: { data: BudgetPage }) {
  const t = useBudgetT();
  const s = t.budget.suggestion;
  const m = (minor: number) => money(minor, data.mainCurrency);
  const accept = useBudgetMutation(async () => {
    for (const x of data.suggestions)
      await rpcOk("budget", "saveEnvelope", {
        period: x.period,
        category: x.category,
        amount: x.amount / 100,
      });
  });
  const week = data.suggestions.find((x) => x.period === "WEEK");
  const month = data.suggestions.find(
    (x) => x.period === "MONTH" && x.category,
  );
  const text = [
    week ? fmt(s.week, { amount: m(week.amount) }) : null,
    month?.category
      ? fmt(s.month, {
          amount: m(month.amount),
          category: t.categories[month.category].toLowerCase(),
        })
      : null,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <ToneBlock tone="entity" icon={BoltIcon} title={s.title}>
      <Text className="text-sm leading-6 text-soft">{text}</Text>
      <Button
        label={s.accept}
        variant="secondary"
        loading={accept.isPending}
        onPress={() => accept.mutate(undefined)}
      />
    </ToneBlock>
  );
}

function Categories({ data }: { data: BudgetPage }) {
  const t = useBudgetT();
  const rows = data.totals.byCategory;
  return (
    <ToneBlock tone="budget" icon={ChartIcon} title={t.budget.categories.title}>
      {rows.length === 0 ? (
        <Muted>{t.budget.categories.empty}</Muted>
      ) : (
        rows.map((row) => (
          <Pressable
            key={row.category}
            accessibilityRole="link"
            accessibilityLabel={fmt(t.budget.categories.detail, {
              name: t.categories[row.category],
            })}
            onPress={() =>
              router.push(`/budget/category/${row.category}` as Href)
            }
            className="gap-1.5 py-1.5"
          >
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="text-[15px] font-medium text-fg">
                {t.categories[row.category]}
              </Text>
              <Text className="text-sm text-soft">
                {money(row.total, data.mainCurrency)}
                <Text className="text-xs text-muted">
                  {` · ${Math.round(row.share * 100)} %`}
                </Text>
              </Text>
            </View>
            <Gauge ratio={row.share} height={8} />
          </Pressable>
        ))
      )}
    </ToneBlock>
  );
}

function Expenses({ data, open }: { data: BudgetPage; open: Open }) {
  const t = useBudgetT();
  const days = new Map<string, ExpenseView[]>();
  for (const e of data.expenses)
    days.set(e.date, [...(days.get(e.date) ?? []), e]);
  return (
    <ToneBlock tone="budget" icon={ListIcon} title={t.budget.expenses.title}>
      {days.size === 0 ? (
        <Muted>{t.budget.expenses.empty}</Muted>
      ) : (
        [...days].map(([day, lines], i) => (
          <View key={day} className={i > 0 ? "border-t border-fg/8 pt-2" : ""}>
            <Text className="pt-1 text-xs font-semibold uppercase tracking-[2px] text-muted">
              {dayLabel(day)}
            </Text>
            {lines.map((e) => (
              <ExpenseRow
                key={e.id}
                expense={e}
                currency={data.mainCurrency}
                onPress={() => open({ kind: "expense", draft: toDraft(e) })}
              />
            ))}
          </View>
        ))
      )}
    </ToneBlock>
  );
}

function Goals({ data, open }: { data: BudgetPage; open: Open }) {
  const t = useBudgetT();
  const g = t.budget.goals;
  const { colors } = useTheme();
  const m = (minor: number) => money(minor, data.mainCurrency);
  return (
    <ToneBlock
      tone="budget"
      icon={LeafIcon}
      title={g.title}
      aside={
        <TextAction
          label={g.new}
          onPress={() =>
            open({
              kind: "goal",
              initial: { name: "", target: "", deadline: "" },
            })
          }
        />
      }
    >
      {data.goals.length === 0 ? <Muted>{g.empty}</Muted> : null}
      {data.goals.map((goal, i) => {
        const p = goal.progress;
        return (
          <View
            key={goal.id}
            className={`gap-4 py-3 ${i > 0 ? "border-t border-fg/8" : ""}`}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${g.edit} · ${goal.name}`}
              onPress={() =>
                open({
                  kind: "goal",
                  initial: {
                    id: goal.id,
                    name: goal.name,
                    target: p.target ? minorToInput(p.target) : "",
                    deadline: goal.deadline ?? "",
                  },
                })
              }
              className="gap-0.5"
            >
              <Text className="font-display text-lg tracking-tight text-fg">
                {goal.name}
              </Text>
              <Text className="text-sm text-soft">
                {p.target > 0
                  ? fmt(g.saved, { saved: m(p.saved), target: m(p.target) })
                  : g.noTarget}
              </Text>
            </Pressable>
            {p.target > 0 ? (
              <LiquidTube
                percent={p.ratio * 100}
                color={colors.budget}
                label={fmt(g.gauge, { name: goal.name })}
              />
            ) : null}
            <View className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 text-sm text-muted">
                {p.ratio >= 1
                  ? g.reached
                  : p.perMonth
                    ? fmt(g.perMonth, { amount: m(p.perMonth) })
                    : ""}
              </Text>
              <TextAction
                label={g.deposit}
                onPress={() =>
                  open({ kind: "deposit", goalId: goal.id, name: goal.name })
                }
              />
            </View>
          </View>
        );
      })}
    </ToneBlock>
  );
}

function Subscriptions({ data, open }: { data: BudgetPage; open: Open }) {
  const t = useBudgetT();
  const s = t.budget.subscriptions;
  const { colors } = useTheme();
  const stop = useBudgetMutation((id: string) =>
    rpcOk("budget", "stopSubscription", id),
  );
  const accept = useBudgetMutation(
    (r: { label: string; amountMinor: number; dayOfMonth: number }) =>
      rpcOk("budget", "acceptRecurring", r),
  );
  return (
    <ToneBlock
      tone="budget"
      icon={RepeatIcon}
      title={s.title}
      aside={
        data.subscriptions.length > 0 ? (
          <Text className="text-sm font-semibold text-budget">
            {fmt(s.monthly, {
              amount: money(data.subscriptionsMonthly, data.mainCurrency),
            })}
          </Text>
        ) : null
      }
    >
      {data.subscriptions.length === 0 ? <Muted>{s.empty}</Muted> : null}
      {data.subscriptions.map((sub, i) => (
        <View
          key={sub.id}
          className={`flex-row items-center gap-3 py-2 ${i > 0 ? "border-t border-fg/8" : ""}`}
        >
          <View className="flex-1">
            <Text className="font-medium text-base text-fg" numberOfLines={1}>
              {sub.name}
            </Text>
            <Text
              className={`text-xs ${sub.today ? "font-semibold text-budget" : "text-muted"}`}
            >
              {sub.today ? s.today : fmt(s.day, { day: sub.dayOfMonth })}
            </Text>
          </View>
          <Text className="font-display text-base text-fg">
            {money(sub.amountMinor, sub.currency)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={fmt(s.stop, { name: sub.name })}
            hitSlop={8}
            disabled={stop.isPending}
            onPress={() => stop.mutate(sub.id)}
            className="size-8 items-center justify-center rounded-full bg-fg/6"
          >
            <CloseIcon size={14} color={colors.muted} />
          </Pressable>
        </View>
      ))}
      {data.recurring.map((r) => (
        <View key={r.key} className="gap-3 rounded-3xl bg-budget/8 p-4">
          <Text className="text-sm leading-5 text-soft">
            {fmt(s.recurring, {
              label: r.label,
              amount: money(r.amount, data.mainCurrency),
              day: r.dayOfMonth,
            })}
          </Text>
          <View className="self-end">
            <TextAction
              label={s.recurringAccept}
              disabled={accept.isPending}
              onPress={() =>
                accept.mutate({
                  label: r.label,
                  amountMinor: r.amount,
                  dayOfMonth: r.dayOfMonth,
                })
              }
            />
          </View>
        </View>
      ))}
      <TextAction
        label={s.new}
        onPress={() => open({ kind: "subscription" })}
      />
    </ToneBlock>
  );
}

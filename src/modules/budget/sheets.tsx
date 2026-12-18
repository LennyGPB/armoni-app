import { useState, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";

import { useBudgetT } from "@/i18n/budget-messages";
import { rpcOk } from "@/lib/rpc";
import { FieldBox } from "@/modules/routines/liquid-parts";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";

import { Label } from "./components";
import {
  BUDGET_CATEGORIES,
  BUDGET_PERIODS,
  cleanAmount,
  minorToInput,
  monthEnd,
  monthLabel,
  shiftDay,
  shortDay,
  useBudgetMutation,
  type BudgetCategory,
  type BudgetPeriod,
  type ExpenseKind,
  type ExpenseView,
} from "./model";

const validCurrency = (c: string) => /^[A-Za-z]{3}$/.test(c);

/** Coquille commune : titre, champs défilants, erreur, boutons. */
function Shell({
  open,
  onClose,
  title,
  error,
  children,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  error: boolean;
  children: ReactNode;
  actions: ReactNode;
}) {
  const t = useBudgetT();
  return (
    <GlassSheet open={open} onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 560 }}
      >
        <Text className="font-display text-2xl text-fg">{title}</Text>
        {children}
        {error ? (
          <Text className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
            {t.budget.sheet.error}
          </Text>
        ) : null}
      </ScrollView>
      <View className="flex-row gap-2">{actions}</View>
    </GlassSheet>
  );
}

function AmountInput({
  value,
  onChange,
  label,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  autoFocus?: boolean;
}) {
  return (
    <FieldBox>
      <BareInput
        accessibilityLabel={label}
        placeholder="0"
        keyboardType="decimal-pad"
        value={value}
        onChangeText={(v) => onChange(cleanAmount(v))}
        autoFocus={autoFocus}
      />
    </FieldBox>
  );
}

function AmountAndCurrency({
  amount,
  currency,
  onAmount,
  onCurrency,
  autoFocus,
}: {
  amount: string;
  currency: string;
  onAmount: (v: string) => void;
  onCurrency: (v: string) => void;
  autoFocus?: boolean;
}) {
  const t = useBudgetT();
  return (
    <View className="flex-row items-end gap-3">
      <View className="flex-1 gap-2">
        <Label>{t.budget.sheet.amount}</Label>
        <AmountInput
          value={amount}
          onChange={onAmount}
          label={t.budget.sheet.amount}
          autoFocus={autoFocus}
        />
      </View>
      <View className="w-24 gap-2">
        <Label>{t.budget.sheet.currency}</Label>
        <FieldBox>
          <BareInput
            accessibilityLabel={t.budget.sheet.currency}
            value={currency}
            maxLength={3}
            autoCapitalize="characters"
            onChangeText={(v) => onCurrency(v.toUpperCase())}
          />
        </FieldBox>
      </View>
    </View>
  );
}

function CategoryChips({
  value,
  onChange,
}: {
  value: BudgetCategory;
  onChange: (c: BudgetCategory) => void;
}) {
  const t = useBudgetT();
  return (
    <View className="gap-2">
      <Label>{t.budget.sheet.category}</Label>
      <ChipGroup
        linked
        options={BUDGET_CATEGORIES.map((c) => ({
          value: c,
          label: t.categories[c],
        }))}
        value={[value]}
        onChange={(v) => {
          const picked = BUDGET_CATEGORIES.find((c) => c === v[0]);
          if (picked) onChange(picked);
        }}
      />
    </View>
  );
}

// ─── Dépense ─────────────────────────────────────────────────

export type ExpenseDraft = {
  id?: string;
  kind: ExpenseKind;
  amount: string;
  currency: string;
  category: BudgetCategory;
  label: string;
  date: string;
};

export const toDraft = (e: ExpenseView): ExpenseDraft => ({
  id: e.id,
  kind: e.kind,
  amount: minorToInput(e.amountMinor),
  currency: e.currency,
  category: e.category,
  label: e.label,
  date: e.date,
});

/** Ajout ou modification d'une dépense (montée seulement quand elle est ouverte). */
export function ExpenseSheet({
  initial,
  today,
  onClose,
}: {
  initial: ExpenseDraft;
  today: string;
  onClose: () => void;
}) {
  const t = useBudgetT();
  const s = t.budget.sheet;
  const [form, setForm] = useState(initial);
  const set = <K extends keyof ExpenseDraft>(key: K, value: ExpenseDraft[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const save = useBudgetMutation(() => {
    const payload = {
      kind: form.kind,
      amount: Number(form.amount),
      currency: form.currency,
      category: form.category,
      label: form.label.trim(),
      date: form.date,
    };
    return initial.id
      ? rpcOk("budget", "updateExpense", initial.id, payload)
      : rpcOk("budget", "addExpense", payload);
  });
  const remove = useBudgetMutation(() =>
    rpcOk("budget", "deleteExpense", initial.id),
  );
  const valid =
    Number(form.amount) > 0 &&
    form.label.trim().length > 0 &&
    validCurrency(form.currency);
  // Les 7 derniers jours (+ la date d'origine si elle est plus ancienne).
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, -i));
  if (!days.includes(initial.date)) days.push(initial.date);
  const busy = save.isPending || remove.isPending;

  return (
    <Shell
      open
      onClose={onClose}
      title={initial.id ? s.expenseEdit : s.expenseCreate}
      error={save.isError || remove.isError}
      actions={
        <>
          {initial.id ? (
            <Button
              label={s.delete}
              variant="ghost"
              loading={remove.isPending}
              disabled={busy}
              onPress={() => remove.mutate(undefined, { onSuccess: onClose })}
            />
          ) : null}
          <Button
            label={s.save}
            className="flex-1"
            loading={save.isPending}
            disabled={!valid || busy}
            onPress={() => save.mutate(undefined, { onSuccess: onClose })}
          />
        </>
      }
    >
      <AmountAndCurrency
        amount={form.amount}
        currency={form.currency}
        onAmount={(v) => set("amount", v)}
        onCurrency={(v) => set("currency", v)}
        autoFocus={!initial.id}
      />
      <View className="gap-2">
        <Label>{s.label}</Label>
        <BareInput
          accessibilityLabel={s.label}
          placeholder={s.labelPlaceholder}
          value={form.label}
          maxLength={120}
          onChangeText={(v) => set("label", v)}
        />
      </View>
      <CategoryChips
        value={form.category}
        onChange={(c) => set("category", c)}
      />
      <View className="gap-2">
        <Label>{s.kind}</Label>
        <ChipGroup
          linked
          options={(["EXPENSE", "REFUND"] as const).map((k) => ({
            value: k,
            label: t.kinds[k],
          }))}
          value={[form.kind]}
          onChange={(v) =>
            (v[0] === "EXPENSE" || v[0] === "REFUND") && set("kind", v[0])
          }
        />
      </View>
      <View className="gap-2">
        <Label>{s.date}</Label>
        <ChipGroup
          linked
          options={days.map((d) => ({ value: d, label: shortDay(d) }))}
          value={[form.date]}
          onChange={(v) => v[0] && set("date", v[0])}
        />
      </View>
    </Shell>
  );
}

// ─── Enveloppe ───────────────────────────────────────────────

const ALL = "all";

export function EnvelopeSheet({
  initial,
  onClose,
}: {
  initial: {
    id?: string;
    period: BudgetPeriod;
    category: BudgetCategory | null;
    amount: string;
  };
  onClose: () => void;
}) {
  const t = useBudgetT();
  const s = t.budget.sheet;
  const [form, setForm] = useState(initial);
  const save = useBudgetMutation(() =>
    rpcOk("budget", "saveEnvelope", {
      period: form.period,
      category: form.category,
      amount: Number(form.amount),
    }),
  );
  const remove = useBudgetMutation(() =>
    rpcOk("budget", "deleteEnvelope", initial.id),
  );
  const busy = save.isPending || remove.isPending;
  return (
    <Shell
      open
      onClose={onClose}
      title={s.envelopeTitle}
      error={save.isError || remove.isError}
      actions={
        <>
          {initial.id ? (
            <Button
              label={s.delete}
              variant="ghost"
              loading={remove.isPending}
              disabled={busy}
              onPress={() => remove.mutate(undefined, { onSuccess: onClose })}
            />
          ) : null}
          <Button
            label={s.save}
            className="flex-1"
            loading={save.isPending}
            disabled={!(Number(form.amount) > 0) || busy}
            onPress={() => save.mutate(undefined, { onSuccess: onClose })}
          />
        </>
      }
    >
      <View className="gap-2">
        <Label>{s.amount}</Label>
        <AmountInput
          label={s.amount}
          value={form.amount}
          onChange={(amount) => setForm((f) => ({ ...f, amount }))}
          autoFocus={!initial.id}
        />
      </View>
      <View className="gap-2">
        <Label>{s.envelopePeriod}</Label>
        <ChipGroup
          linked
          options={BUDGET_PERIODS.map((p) => ({
            value: p,
            label: t.budget.period[p],
          }))}
          value={[form.period]}
          onChange={(v) => {
            const period = BUDGET_PERIODS.find((p) => p === v[0]);
            if (period) setForm((f) => ({ ...f, period }));
          }}
        />
      </View>
      <View className="gap-2">
        <Label>{s.envelopeCategory}</Label>
        <ChipGroup
          linked
          options={[
            { value: ALL, label: s.all },
            ...BUDGET_CATEGORIES.map((c) => ({
              value: c,
              label: t.categories[c],
            })),
          ]}
          value={[form.category ?? ALL]}
          onChange={(v) => {
            if (!v[0]) return;
            setForm((f) => ({
              ...f,
              category: BUDGET_CATEGORIES.find((c) => c === v[0]) ?? null,
            }));
          }}
        />
      </View>
    </Shell>
  );
}

// ─── Abonnement ──────────────────────────────────────────────

export function SubscriptionSheet({
  currency,
  onClose,
}: {
  currency: string;
  onClose: () => void;
}) {
  const t = useBudgetT();
  const s = t.budget.sheet;
  const [form, setForm] = useState({
    name: "",
    amount: "",
    currency,
    dayOfMonth: "1",
    category: "subscriptions" as BudgetCategory,
  });
  const day = Number(form.dayOfMonth);
  const save = useBudgetMutation(() =>
    rpcOk("budget", "saveSubscription", null, {
      name: form.name.trim(),
      amount: Number(form.amount),
      currency: form.currency,
      dayOfMonth: day,
      category: form.category,
    }),
  );
  const valid =
    form.name.trim().length > 0 &&
    Number(form.amount) > 0 &&
    validCurrency(form.currency) &&
    day >= 1 &&
    day <= 31;
  return (
    <Shell
      open
      onClose={onClose}
      title={s.subscriptionTitle}
      error={save.isError}
      actions={
        <Button
          label={s.save}
          className="flex-1"
          loading={save.isPending}
          disabled={!valid}
          onPress={() => save.mutate(undefined, { onSuccess: onClose })}
        />
      }
    >
      <View className="gap-2">
        <Label>{s.name}</Label>
        <BareInput
          accessibilityLabel={s.name}
          placeholder={s.namePlaceholder}
          value={form.name}
          maxLength={80}
          autoFocus
          onChangeText={(name) => setForm((f) => ({ ...f, name }))}
        />
      </View>
      <AmountAndCurrency
        amount={form.amount}
        currency={form.currency}
        onAmount={(amount) => setForm((f) => ({ ...f, amount }))}
        onCurrency={(c) => setForm((f) => ({ ...f, currency: c }))}
      />
      <View className="gap-2">
        <Label>{s.day}</Label>
        <View className="w-24">
          <FieldBox>
            <BareInput
              accessibilityLabel={s.day}
              keyboardType="number-pad"
              value={form.dayOfMonth}
              onChangeText={(v) =>
                setForm((f) => ({
                  ...f,
                  dayOfMonth: v.replace(/\D/g, "").slice(0, 2),
                }))
              }
            />
          </FieldBox>
        </View>
      </View>
      <CategoryChips
        value={form.category}
        onChange={(category) => setForm((f) => ({ ...f, category }))}
      />
    </Shell>
  );
}

// ─── Objectif d'épargne ──────────────────────────────────────

/** Échéances proposées : fin de mois dans 3, 6, 12 et 24 mois. */
const DEADLINES = [3, 6, 12, 24];

export function GoalSheet({
  initial,
  today,
  onClose,
}: {
  initial: { id?: string; name: string; target: string; deadline: string };
  today: string;
  onClose: () => void;
}) {
  const t = useBudgetT();
  const s = t.budget.sheet;
  const [form, setForm] = useState(initial);
  const save = useBudgetMutation(() =>
    rpcOk("budget", "saveGoal", initial.id ?? null, {
      name: form.name.trim(),
      target: Number(form.target),
      deadline: form.deadline || null,
    }),
  );
  const archive = useBudgetMutation(() =>
    rpcOk("budget", "archiveGoal", initial.id),
  );
  const deadlines = DEADLINES.map((n) => monthEnd(today, n));
  if (initial.deadline && !deadlines.includes(initial.deadline))
    deadlines.unshift(initial.deadline);
  const busy = save.isPending || archive.isPending;
  return (
    <Shell
      open
      onClose={onClose}
      title={s.goalTitle}
      error={save.isError || archive.isError}
      actions={
        <>
          {initial.id ? (
            <Button
              label={s.archive}
              variant="ghost"
              loading={archive.isPending}
              disabled={busy}
              onPress={() => archive.mutate(undefined, { onSuccess: onClose })}
            />
          ) : null}
          <Button
            label={s.save}
            className="flex-1"
            loading={save.isPending}
            disabled={!form.name.trim() || !(Number(form.target) > 0) || busy}
            onPress={() => save.mutate(undefined, { onSuccess: onClose })}
          />
        </>
      }
    >
      <View className="gap-2">
        <Label>{s.name}</Label>
        <BareInput
          accessibilityLabel={s.name}
          placeholder={s.goalNamePlaceholder}
          value={form.name}
          maxLength={80}
          autoFocus={!initial.id}
          onChangeText={(name) => setForm((f) => ({ ...f, name }))}
        />
      </View>
      <View className="gap-2">
        <Label>{s.target}</Label>
        <AmountInput
          label={s.target}
          value={form.target}
          onChange={(target) => setForm((f) => ({ ...f, target }))}
        />
      </View>
      <View className="gap-2">
        <Label>{s.deadline}</Label>
        <ChipGroup
          linked
          options={deadlines.map((d) => ({ value: d, label: monthLabel(d) }))}
          value={form.deadline ? [form.deadline] : []}
          onChange={(v) => setForm((f) => ({ ...f, deadline: v[0] ?? "" }))}
        />
      </View>
    </Shell>
  );
}

export function DepositSheet({
  goalId,
  name,
  onClose,
}: {
  goalId: string;
  name: string;
  onClose: () => void;
}) {
  const t = useBudgetT();
  const [amount, setAmount] = useState("");
  const save = useBudgetMutation(() =>
    rpcOk("budget", "addDeposit", goalId, Number(amount)),
  );
  return (
    <Shell
      open
      onClose={onClose}
      title={name}
      error={save.isError}
      actions={
        <Button
          label={t.budget.sheet.save}
          className="flex-1"
          loading={save.isPending}
          disabled={!(Number(amount) > 0)}
          onPress={() => save.mutate(undefined, { onSuccess: onClose })}
        />
      }
    >
      <View className="gap-2">
        <Label>{t.budget.goals.depositAmount}</Label>
        <AmountInput
          label={t.budget.goals.depositAmount}
          value={amount}
          onChange={setAmount}
          autoFocus
        />
      </View>
    </Shell>
  );
}

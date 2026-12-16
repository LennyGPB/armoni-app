import { useState } from "react";
import { Text, View } from "react-native";

import { useBudgetPlanT } from "@/i18n/budget-plan-messages";
import { api } from "@/lib/api";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";

import { Label } from "./components";
import { cleanAmount, useBudgetMutation } from "./model";

/** Nouvel achat prévu : libellé + montant. */
export function PurchaseSheet({ onClose }: { onClose: () => void }) {
  const t = useBudgetPlanT().sheet;
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const save = useBudgetMutation(() =>
    api("/budget/purchases", {
      method: "POST",
      body: { label: label.trim(), amount: Number(amount) },
    }),
  );
  const valid = label.trim().length > 0 && Number(amount) > 0;
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{t.purchase}</Text>
      <View className="gap-2">
        <Label>{t.label}</Label>
        <BareInput
          accessibilityLabel={t.label}
          placeholder={t.purchasePlaceholder}
          value={label}
          maxLength={80}
          autoFocus
          onChangeText={setLabel}
        />
      </View>
      <View className="gap-2">
        <Label>{t.amount}</Label>
        <BareInput
          accessibilityLabel={t.amount}
          placeholder="0"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={(v) => setAmount(cleanAmount(v))}
        />
      </View>
      {save.isError ? (
        <Text className="text-sm text-danger">{t.error}</Text>
      ) : null}
      <Button
        label={t.save}
        loading={save.isPending}
        disabled={!valid}
        onPress={() => save.mutate(undefined, { onSuccess: onClose })}
      />
    </GlassSheet>
  );
}

/** Nouveau revenu : libellé, montant, jour, chaque mois ou une fois. */
export function IncomeSheet({ onClose }: { onClose: () => void }) {
  const t = useBudgetPlanT().sheet;
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("1");
  const [recurring, setRecurring] = useState(true);
  const save = useBudgetMutation(() =>
    api("/budget/incomes", {
      method: "POST",
      body: {
        label: label.trim(),
        amount: Number(amount),
        dayOfMonth: Number(day),
        recurring,
      },
    }),
  );
  const dayValue = Number(day);
  const valid =
    label.trim().length > 0 &&
    Number(amount) > 0 &&
    dayValue >= 1 &&
    dayValue <= 31;
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{t.income}</Text>
      <View className="gap-2">
        <Label>{t.label}</Label>
        <BareInput
          accessibilityLabel={t.label}
          placeholder={t.incomePlaceholder}
          value={label}
          maxLength={80}
          autoFocus
          onChangeText={setLabel}
        />
      </View>
      <View className="flex-row gap-4">
        <View className="flex-1 gap-2">
          <Label>{t.amount}</Label>
          <BareInput
            accessibilityLabel={t.amount}
            placeholder="0"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(v) => setAmount(cleanAmount(v))}
          />
        </View>
        <View className="w-28 gap-2">
          <Label>{t.day}</Label>
          <BareInput
            accessibilityLabel={t.day}
            keyboardType="number-pad"
            value={day}
            onChangeText={(v) => setDay(v.replace(/\D/g, "").slice(0, 2))}
          />
        </View>
      </View>
      <ChipGroup
        options={[
          { value: "monthly", label: t.recurring },
          { value: "once", label: t.once },
        ]}
        value={[recurring ? "monthly" : "once"]}
        linked
        onChange={([next]) => {
          if (next) setRecurring(next === "monthly");
        }}
      />
      {save.isError ? (
        <Text className="text-sm text-danger">{t.error}</Text>
      ) : null}
      <Button
        label={t.save}
        loading={save.isPending}
        disabled={!valid}
        onPress={() => save.mutate(undefined, { onSuccess: onClose })}
      />
    </GlassSheet>
  );
}

import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { useBudgetT } from "@/i18n/budget-messages";
import { Drop } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";

import { money, type ExpenseView } from "./model";

/** Petit intitulé de champ. */
export function Label({ children }: { children: string }) {
  return <Text className="text-sm font-semibold text-muted">{children}</Text>;
}

/** Action discrète en texte, à la couleur du Budget. */
export function TextAction({
  label,
  onPress,
  accessibilityLabel,
  disabled,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={8}
      disabled={disabled}
      onPress={onPress}
      className={disabled ? "opacity-40" : ""}
    >
      <Text className="text-[15px] font-semibold text-budget">{label}</Text>
    </Pressable>
  );
}

/** Jauge : une seule couleur (celle du Budget), bout arrondi. */
export function Gauge({
  ratio,
  label,
  height = 10,
}: {
  ratio: number;
  label?: string;
  height?: number;
}) {
  const percent = Math.max(2, Math.min(100, Math.round(ratio * 100)));
  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      className="overflow-hidden rounded-full bg-fg/6"
      style={{ height }}
    >
      <View
        className="h-full rounded-full bg-budget"
        style={{ width: `${percent}%` }}
      />
    </View>
  );
}

/** Ligne de dépense (toucher : modifier). */
export function ExpenseRow({
  expense: e,
  currency,
  detail,
  onPress,
}: {
  expense: ExpenseView;
  currency: string;
  /** Sous-titre (sinon : catégorie / remboursement / abonnement). */
  detail?: string;
  onPress: () => void;
}) {
  const t = useBudgetT();
  const { colors } = useTheme();
  const sub =
    detail ??
    (e.kind === "REFUND"
      ? t.budget.expenses.refund
      : e.source === "SUBSCRIPTION"
        ? t.budget.expenses.subscription
        : t.categories[e.category]) +
      (e.currency !== currency ? ` · ${money(e.amountMinor, e.currency)}` : "");
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 py-2.5 active:opacity-60"
    >
      {detail ? null : <Drop color={colors.budget} />}
      <View className="flex-1">
        <Text className="text-base text-fg" numberOfLines={1}>
          {e.label}
        </Text>
        <Text className="text-xs text-muted" numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Text
        className={`font-display text-base ${e.kind === "REFUND" ? "text-accent" : "text-fg"}`}
      >
        {e.kind === "REFUND" ? "+" : ""}
        {money(e.mainMinor, currency)}
      </Text>
    </Pressable>
  );
}

/** Un chiffre : bordure fine, sans fond. */
export function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 gap-0.5 rounded-3xl border border-fg/12 px-4 py-3">
      <Text className="font-display text-2xl tracking-tight text-fg">
        {value}
      </Text>
      <Text className="text-xs text-muted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text className="text-sm text-muted">{children}</Text>;
}

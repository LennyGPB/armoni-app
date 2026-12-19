import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { useReadingOwnT } from "@/i18n/reading-own-messages";
import { useReadingT } from "@/i18n/reading-messages";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { GlassSheet } from "@/ui/glass-sheet";
import { MinusIcon, PlusIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";

import { fmt, readingAction, useReadingMutation } from "./model";

const JUMPS = [5, 10, 20] as const;

/** La page atteinte : un grand chiffre qu'on écrit, ou qu'on fait avancer du pouce. */
export function PagePicker({
  page,
  total,
  onPage,
}: {
  page: number;
  total: number | null;
  onPage: (page: number) => void;
}) {
  const own = useReadingOwnT();
  const t = useReadingT().detail;
  const { colors } = useTheme();
  const max = total ?? 10000;
  const move = (by: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPage(Math.min(max, Math.max(0, page + by)));
  };
  return (
    <View className="items-center gap-6">
      <View className="flex-row items-center gap-4">
        <Round label={own.less} onPress={() => move(-1)}>
          <MinusIcon size={20} color={colors.fg} strokeWidth={2.4} />
        </Round>
        <View className="items-center">
          <TextInput
            accessibilityLabel={t.pageInput}
            keyboardType="number-pad"
            maxLength={5}
            selectTextOnFocus
            value={String(page)}
            onChangeText={(text) =>
              onPage(Math.min(max, Number(text.replace(/\D/g, "")) || 0))
            }
            selectionColor={`${colors.accent}66`}
            cursorColor={colors.accent}
            className="text-center font-display text-fg"
            style={{ fontSize: 72, minWidth: 168, height: 96, padding: 0 }}
          />
          <Text className="text-sm text-muted">
            {total ? fmt(own.ofPages, { count: total }) : own.page}
          </Text>
        </View>
        <Round label={own.more} onPress={() => move(1)}>
          <PlusIcon size={20} color={colors.fg} strokeWidth={2.4} />
        </Round>
      </View>
      {/* Reliées : la même matière, de plus en plus loin. */}
      <View className="flex-row items-center">
        {JUMPS.map((count, i) => (
          <View key={count} className="flex-row items-center">
            {i > 0 ? (
              <View
                style={{
                  width: 16,
                  height: 8,
                  marginHorizontal: -2,
                  backgroundColor: `${colors.accent}40`,
                }}
              />
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={fmt(own.plus, { count })}
              onPress={() => move(count)}
              className="h-12 min-w-[72px] items-center justify-center rounded-full bg-accent/15 px-4 active:opacity-60"
            >
              <Text className="font-display text-lg text-accent">
                {fmt(own.plus, { count })}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

function Round({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      className="size-12 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
    >
      {children}
    </Pressable>
  );
}

/**
 * « Noter ma lecture » : la page où on en est. Avancer compte comme une lecture du jour ;
 * reculer est une correction.
 */
export function PageSheet({
  bookId,
  current,
  total,
  onClose,
  onFinished,
}: {
  bookId: string;
  current: number;
  total: number | null;
  onClose: () => void;
  /** Dernière page atteinte : le livre est lu. */
  onFinished?: () => void;
}) {
  const own = useReadingOwnT();
  const t = useReadingT();
  const [page, setPage] = useState(current);
  const save = useReadingMutation((value: number | null) =>
    value !== null && value < current
      ? readingAction("updateProgress", { bookId, page: value, percent: null })
      : readingAction("logReadingAction", { bookId, page: value }),
  );
  const send = (value: number | null) =>
    save.mutate(value, {
      onSuccess: () => {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        onClose();
        if (value !== null && total !== null && value >= total) onFinished?.();
      },
    });
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="text-center font-display text-2xl text-fg">
        {own.where}
      </Text>
      <PagePicker page={page} total={total} onPage={setPage} />
      {save.isError ? (
        <Text className="text-center text-sm text-danger">
          {t.errors.generic}
        </Text>
      ) : null}
      <View className="gap-2 pt-1">
        <Button
          label={own.unknown}
          variant="ghost"
          disabled={save.isPending}
          onPress={() => send(null)}
        />
        <LiquidButton
          label={t.detail.save}
          disabled={page === current}
          loading={save.isPending}
          onPress={() => send(page)}
        />
      </View>
    </GlassSheet>
  );
}

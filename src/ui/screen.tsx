import { router } from "expo-router";
import type { ReactNode } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "./backdrop";
import { Entity } from "./entity";
import { UserIcon } from "./icons";

/**
 * Écran d'onglet : fond dégradé, en-tête (petite entité + titre + profil), contenu défilant
 * avec la place de la barre du bas. Tirer vers le bas rafraîchit si `onRefresh` est fourni.
 */
export function Screen({
  title,
  children,
  refreshing = false,
  onRefresh,
}: {
  title: string;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg">
      <Backdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 120,
        }}
        contentContainerClassName="gap-6 px-5"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          ) : undefined
        }
      >
        <View className="flex-row items-center justify-between py-2">
          <View className="flex-row items-center gap-3">
            <Entity size="xs" />
            <Text
              accessibilityRole="header"
              className="font-display-bold text-base uppercase tracking-[3px] text-fg"
            >
              {title}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.profile.title}
            hitSlop={10}
            onPress={() => router.push("/profile")}
            className="size-10 items-center justify-center rounded-full"
          >
            <UserIcon color={colors.soft} />
          </Pressable>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

/** Bloc au contour fin (D.A. Armoni). */
export function Block({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-3 rounded-4xl border border-fg/12 p-5">
      {title ? (
        <Text className="font-semibold text-sm text-accent">{title}</Text>
      ) : null}
      {children}
    </View>
  );
}

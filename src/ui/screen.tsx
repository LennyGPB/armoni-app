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
import { UserIcon, WaveIcon } from "./icons";

/**
 * Écran d'onglet : fond dégradé, en-tête fixe (petite entité + titre + profil), contenu défilant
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
      {/* En-tête fixe (comme la barre du haut du web) : petite entité, titre, profil. */}
      <View
        style={{ paddingTop: insets.top }}
        className="border-b border-fg/8 bg-bg/90 px-5"
      >
        <View className="h-16 flex-row items-center justify-between gap-4">
          <View className="flex-1 flex-row items-center gap-2.5">
            <Entity size="xs">
              <WaveIcon size={14} color="#ffffff" strokeWidth={2.6} />
            </Entity>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className="flex-1 font-display text-lg uppercase tracking-[3.2px] text-fg"
            >
              {title}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.profile.title}
            hitSlop={6}
            onPress={() => router.push("/profile")}
            className="size-11 items-center justify-center rounded-full active:bg-fg/6"
          >
            <UserIcon color={colors.soft} />
          </Pressable>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingTop: 24,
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

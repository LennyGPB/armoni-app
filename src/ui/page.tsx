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

import { useTheme } from "@/theme/theme";

import { Backdrop } from "./backdrop";
import { ArrowLeftIcon } from "./icons";

/**
 * Écran empilé (hors onglets) : fond, bouton retour, titre, contenu défilant.
 * `footer` : bouton flottant en bas (ex. « Nouvelle habitude »).
 */
export function Page({
  title,
  backLabel,
  aside,
  children,
  footer,
  refreshing = false,
  onRefresh,
}: {
  title?: string;
  backLabel: string;
  aside?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg">
      <Backdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + (footer ? 120 : 40),
        }}
        contentContainerClassName="gap-6 px-5"
        keyboardShouldPersistTaps="handled"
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
        <View className="flex-row items-center justify-between py-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            hitSlop={10}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
            className="size-11 items-center justify-center rounded-full bg-fg/6"
          >
            <ArrowLeftIcon color={colors.fg} />
          </Pressable>
          {aside}
        </View>
        {title ? (
          <Text
            accessibilityRole="header"
            className="font-display text-[32px] leading-10 tracking-tight text-fg"
          >
            {title}
          </Text>
        ) : null}
        {children}
      </ScrollView>
      {footer ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0 bottom-0 px-5"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

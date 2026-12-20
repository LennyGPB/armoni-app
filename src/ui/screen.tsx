import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedRef,
  useScrollOffset,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "./backdrop";
import { BottomCover } from "./bottom-cover";
import { Entity } from "./entity";
import { UserIcon } from "./icons";
import { usePullToRefresh } from "./pull";
import { ScrollContext } from "./sortable";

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
  const [screen, setScreen] = useState(0);
  const pull = usePullToRefresh(refreshing, onRefresh);
  const ref = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(ref);
  return (
    <View
      className="flex-1 bg-bg"
      onLayout={(e) => setScreen(e.nativeEvent.layout.height)}
    >
      <Backdrop />
      {/* En-tête fixe (comme la barre du haut du web) : petite entité, titre, profil. */}
      <View
        style={{ paddingTop: insets.top }}
        className="border-b border-fg/8 bg-bg/90 px-5"
      >
        <View className="h-16 flex-row items-center justify-between gap-4">
          <View className="flex-1 flex-row items-center gap-2.5">
            <Entity size="xs" />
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
      <Animated.ScrollView
        ref={ref}
        contentContainerStyle={{
          gap: 24,
          paddingHorizontal: 20,
          paddingTop: 24,
          paddingBottom: insets.bottom + 120,
        }}
        refreshControl={pull}
      >
        <ScrollContext value={{ ref, offset }}>{children}</ScrollContext>
      </Animated.ScrollView>
      {/* Jusqu'au milieu de la barre d'onglets. */}
      <BottomCover height={Math.max(insets.bottom, 12) + 32} screen={screen} />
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

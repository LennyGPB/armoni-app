import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/theme";

import { Backdrop } from "./backdrop";
import { BottomCover } from "./bottom-cover";
import { Entity } from "./entity";
import { ArrowLeftIcon } from "./icons";
import { usePullToRefresh } from "./pull";
import { bottomSpace } from "@/ui/bottom-space";

/**
 * Écran empilé (hors onglets) : fond, goutte de retour + titre sur une ligne, contenu défilant.
 * `footer` : bouton flottant en bas (ex. « Nouvelle habitude »), avec un second au-dessus au besoin.
 */
export function Page({
  title,
  backLabel,
  aside,
  children,
  footer,
  ambient,
  refreshing = false,
  onRefresh,
}: {
  title?: string;
  backLabel: string;
  aside?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Calque derrière le haut du contenu (il défile avec lui), ex. couverture floutée. */
  ambient?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  /** Hauteur du pied, marge du bas comprise : le contenu défile jusqu'au-dessus. */
  const [footerHeight, setFooterHeight] = useState(insets.bottom + 112);
  const [screen, setScreen] = useState(0);
  const pull = usePullToRefresh(refreshing, onRefresh);
  /** Contenu passé sous l'heure et la batterie : un voile les garde lisibles. */
  const [under, setUnder] = useState(false);
  return (
    <View
      className="flex-1 bg-bg"
      onLayout={(e) => setScreen(e.nativeEvent.layout.height)}
    >
      <Backdrop />
      <ScrollView
        scrollEventThrottle={64}
        onScroll={(e) => setUnder(e.nativeEvent.contentOffset.y > 12)}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: footer ? footerHeight + 24 : insets.bottom + 40,
        }}
        contentContainerClassName="gap-6 px-5"
        keyboardShouldPersistTaps="handled"
        refreshControl={pull}
      >
        {ambient}
        {/* Comme le web : goutte verte (retour) et titre sur la même ligne. */}
        <View className="flex-row items-center gap-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            hitSlop={8}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
            className="active:opacity-80"
          >
            <Entity
              size={44}
              fixed
              still
              gradient={[colors.accent, colors.accent, colors.accent]}
            >
              <ArrowLeftIcon
                size={20}
                color={colors.onAccent}
                strokeWidth={2.2}
              />
            </Entity>
          </Pressable>
          <View className="flex-1">
            {title ? (
              <Text
                accessibilityRole="header"
                className="font-display text-[28px] leading-[34px] tracking-tight text-fg"
              >
                {title}
              </Text>
            ) : null}
          </View>
          {aside}
        </View>
        {children}
      </ScrollView>
      {under ? (
        <Animated.View
          entering={FadeIn.duration(160)}
          exiting={FadeOut.duration(160)}
          pointerEvents="none"
          className="absolute inset-x-0 top-0"
        >
          <LinearGradient
            colors={[colors.bg, `${colors.bg}e6`, `${colors.bg}00`]}
            locations={[0, 0.7, 1]}
            style={{ height: insets.top + 14 }}
          />
        </Animated.View>
      ) : null}
      {footer ? (
        <BottomCover height={footerHeight - 28} screen={screen} />
      ) : null}
      {footer ? (
        <View
          pointerEvents="box-none"
          onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}
          className="absolute inset-x-0 bottom-0 px-5"
          style={{ paddingBottom: bottomSpace(insets.bottom) }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

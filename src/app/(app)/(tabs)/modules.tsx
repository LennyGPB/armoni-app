import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useHome } from "@/home/model";
import { deviceLocale, useT } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { formatIcu } from "@/lib/icu";
import { ModuleCards, useCards } from "@/modules/cards";
import { Discover } from "@/modules/discover";
import { MODULE_KEYS } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { SlidersIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";

/** Onglet Modules : les cartes des modules actifs, puis ceux à découvrir (tuiles à faire glisser). */
export default function ModulesTab() {
  const t = useT();
  const tc = useModuleCardsT();
  const { colors } = useTheme();
  const home = useHome();
  const cards = useCards();
  const enabled = new Set(home.data?.modules ?? []);
  const others = home.data
    ? MODULE_KEYS.filter((key) => !enabled.has(key))
    : [];

  return (
    <Screen
      title={t.tabs.modules}
      refreshing={cards.isRefetching}
      onRefresh={() => {
        void cards.refetch();
        void home.refetch();
      }}
    >
      <View className="gap-4">
        <View className="gap-1">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="font-display text-xl tracking-tight text-fg">
              {home.data
                ? formatIcu(
                    tc.modules.count,
                    { active: enabled.size, total: MODULE_KEYS.length },
                    deviceLocale,
                  )
                : tc.modules.title}
            </Text>
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => router.push("/profile")}
              className="h-9 flex-row items-center gap-2 rounded-full border border-fg/8 bg-surface px-3.5 active:opacity-60"
            >
              <SlidersIcon size={15} color={colors.muted} strokeWidth={2} />
              <Text className="font-medium text-sm text-soft">
                {tc.modules.settings}
              </Text>
            </Pressable>
          </View>
          {enabled.size > 1 ? (
            <Text className="text-sm text-soft">
              {LIFE_MESSAGES[deviceLocale].cards.hold}
            </Text>
          ) : null}
        </View>
        <ModuleCards />
      </View>
      <Discover modules={others} />
    </Screen>
  );
}

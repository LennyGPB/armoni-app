import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { formatIcu } from "@/lib/icu";
import { useTheme } from "@/theme/theme";
import { SlidersIcon } from "@/ui/icons";

/** En-tête de l'onglet Modules : combien sont actifs, et l'accès aux réglages. */
export function ModulesHeader({
  active,
  total,
}: {
  active: number;
  total: number;
}) {
  const t = useModuleCardsT().modules;
  const { colors } = useTheme();
  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between gap-3">
        <View
          accessible
          accessibilityLabel={formatIcu(
            t.count,
            { active, total },
            deviceLocale,
          )}
          className="flex-row items-baseline gap-2"
        >
          <Text className="font-display text-4xl tracking-tight text-fg">
            {active}
            <Text className="text-muted">/{total}</Text>
          </Text>
          <Text className="font-display text-xl tracking-tight text-soft">
            {t.active.toLowerCase()}
          </Text>
        </View>
        {/* Une goutte neutre : présente sans attirer l'œil. */}
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t.settings}
          hitSlop={6}
          onPress={() => router.push("/profile")}
          className="size-11 items-center justify-center border border-fg/8 bg-surface active:opacity-60"
          style={{
            borderTopLeftRadius: 23,
            borderTopRightRadius: 20,
            borderBottomRightRadius: 23,
            borderBottomLeftRadius: 18,
          }}
        >
          <SlidersIcon size={20} color={colors.soft} />
        </Pressable>
      </View>

      {active > 1 ? (
        <Text className="text-sm text-muted">
          {LIFE_MESSAGES[deviceLocale].cards.hold}
        </Text>
      ) : null}
    </View>
  );
}

import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Fragment } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { formatIcu } from "@/lib/icu";
import { MODULES, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { SlidersIcon } from "@/ui/icons";

const BEAD = 14;

/**
 * En-tête de l'onglet Modules : combien sont actifs, et une perle par module à sa couleur. Les
 * actives, dans l'ordre choisi, sont reliées ; les autres attendent au bout du fil.
 */
export function ModulesHeader({
  active,
  others,
}: {
  active: ModuleKey[];
  others: ModuleKey[];
}) {
  const t = useModuleCardsT().modules;
  const { colors } = useTheme();
  const total = active.length + others.length;
  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <View
          accessible
          accessibilityLabel={formatIcu(
            t.count,
            { active: active.length, total },
            deviceLocale,
          )}
          className="flex-row items-baseline gap-2"
        >
          <Text className="font-display text-4xl tracking-tight text-fg">
            {active.length}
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

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="flex-row items-center"
      >
        {[...active, ...others].map((key, i) => {
          const tone = colors[MODULES[key].tone];
          const on = i < active.length;
          const before = active[i - 1];
          return (
            <Fragment key={key}>
              {i === 0 ? null : (
                <View style={{ flex: 1, height: 5, marginHorizontal: -2 }}>
                  {on && before ? (
                    <Animated.View
                      entering={FadeIn.delay(i * 45 + 120).duration(240)}
                      style={{ flex: 1 }}
                    >
                      <LinearGradient
                        colors={[colors[MODULES[before].tone], tone]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{ flex: 1 }}
                      />
                    </Animated.View>
                  ) : null}
                </View>
              )}
              <Animated.View
                entering={ZoomIn.delay(i * 45).duration(280)}
                style={{
                  width: BEAD,
                  height: BEAD,
                  borderRadius: BEAD / 2,
                  backgroundColor: on ? tone : "transparent",
                  borderWidth: on ? 0 : 2,
                  borderColor: `${tone}66`,
                }}
              />
            </Fragment>
          );
        })}
      </View>

      {active.length > 1 ? (
        <Text className="text-xs text-muted">
          {LIFE_MESSAGES[deviceLocale].cards.hold}
        </Text>
      ) : null}
    </View>
  );
}

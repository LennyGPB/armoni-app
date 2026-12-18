import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { HOME_KEY, useHome } from "@/home/model";
import { deviceLocale, useT } from "@/i18n";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { useOnboardingT } from "@/onboarding/model";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { CARDS_KEY, ModuleCards, useCards } from "@/modules/cards";
import { MODULE_KEYS, MODULES, type ModuleKey } from "@/onboarding/model";
import { BubbleIcon } from "@/ui/bubble-icon";
import { PlusIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";

/** Onglet Modules : les cartes des modules actifs, puis ceux à découvrir (activés d'un tap). */
export default function ModulesTab() {
  const t = useT();
  const tc = useModuleCardsT();
  const to = useOnboardingT();
  const client = useQueryClient();
  const home = useHome();
  const cards = useCards();
  const enabled = new Set(home.data?.modules ?? []);
  const others = home.data
    ? MODULE_KEYS.filter((key) => !enabled.has(key))
    : [];

  const enable = useMutation({
    mutationFn: (key: ModuleKey) =>
      api(`/me/modules/${key}`, { method: "PUT", body: { enabled: true } }),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: CARDS_KEY });
    },
  });

  return (
    <Screen
      title={t.tabs.modules}
      refreshing={cards.isRefetching}
      onRefresh={() => {
        void cards.refetch();
        void home.refetch();
      }}
    >
      {/* Titre et compteur sur une ligne (comme le web). */}
      <View className="flex-row items-baseline justify-between gap-3">
        <Text
          numberOfLines={1}
          className="flex-1 font-display text-lg tracking-tight text-fg"
        >
          {tc.modules.title}
        </Text>
        {home.data ? (
          <Text
            className="text-sm text-muted"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatIcu(
              tc.modules.count,
              { active: enabled.size, total: MODULE_KEYS.length },
              deviceLocale,
            )}
          </Text>
        ) : null}
      </View>
      <View className="gap-3">
        <View className="flex-row items-baseline justify-between">
          <Text className="font-semibold text-xs uppercase tracking-[2.4px] text-muted">
            {tc.modules.active}
          </Text>
          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            onPress={() => router.push("/profile")}
          >
            <Text className="font-medium text-sm text-muted">
              {tc.modules.settings}
            </Text>
          </Pressable>
        </View>
        <ModuleCards />
      </View>
      {others.length > 0 ? (
        <View className="mt-4 gap-4">
          <View className="gap-1">
            <Text className="font-semibold text-xs uppercase tracking-[2.4px] text-muted">
              {tc.modules.discover}
            </Text>
            <Text className="text-sm text-soft">{tc.modules.discoverHint}</Text>
          </View>
          {others.map((key, i) => {
            const def = MODULES[key];
            const name = to.registry[key].name;
            return (
              <Animated.View
                key={key}
                entering={FadeInDown.delay(i * 60).duration(300)}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={formatIcu(
                    tc.modules.enable,
                    { name },
                    deviceLocale,
                  )}
                  disabled={enable.isPending}
                  onPress={() => enable.mutate(key)}
                  className="flex-row items-center gap-4 rounded-4xl border border-fg/12 py-3 pl-3.5 pr-3 active:bg-fg/6"
                >
                  <BubbleIcon tone={def.tone} icon={def.icon} size={48} />
                  <View className="flex-1 gap-0.5">
                    <Text className="font-display text-lg tracking-tight text-fg">
                      {name}
                    </Text>
                    <Text
                      className="text-sm leading-5 text-muted"
                      numberOfLines={2}
                    >
                      {to.registry[key].description}
                    </Text>
                  </View>
                  {/* Goutte d'action : la matière du module, « + » embossé. */}
                  <View
                    className={`size-11 items-center justify-center ${
                      enable.isPending && enable.variables === key
                        ? "opacity-50"
                        : ""
                    }`}
                  >
                    <BubbleIcon tone={def.tone} icon={PlusIcon} size={32} />
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
          {enable.isError ? (
            <View className="rounded-2xl bg-danger/10 px-4 py-3">
              <Text className="text-sm text-danger">{tc.modules.error}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

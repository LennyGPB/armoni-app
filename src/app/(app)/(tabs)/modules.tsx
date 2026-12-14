import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Pressable, Text, View } from "react-native";

import { HOME_KEY, useHome } from "@/home/model";
import { deviceLocale, useT } from "@/i18n";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { useOnboardingT } from "@/onboarding/model";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { CARDS_KEY, ModuleCards, useCards } from "@/modules/cards";
import { MODULE_KEYS, MODULES, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { PlusIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";

/** Onglet Modules : les cartes des modules actifs, puis ceux à découvrir (activés d'un tap). */
export default function ModulesTab() {
  const t = useT();
  const tc = useModuleCardsT();
  const to = useOnboardingT();
  const { colors } = useTheme();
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
      <ModuleCards />
      {others.length > 0 ? (
        <View className="gap-3">
          <View className="gap-1">
            <Text className="font-display text-xl text-fg">
              {tc.modules.discover}
            </Text>
            <Text className="text-sm text-muted">
              {tc.modules.discoverHint}
            </Text>
          </View>
          {others.map((key) => {
            const def = MODULES[key];
            const name = to.registry[key].name;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={formatIcu(
                  tc.modules.enable,
                  { name },
                  deviceLocale,
                )}
                disabled={enable.isPending}
                onPress={() => enable.mutate(key)}
                className="flex-row items-center gap-3 rounded-3xl border border-fg/12 px-4 py-3 active:opacity-80"
              >
                <BubbleIcon tone={def.tone} icon={def.icon} size={36} />
                <View className="flex-1">
                  <Text className="text-base font-semibold text-fg">
                    {name}
                  </Text>
                  <Text className="text-sm text-muted" numberOfLines={1}>
                    {to.registry[key].description}
                  </Text>
                </View>
                <View className="size-8 items-center justify-center rounded-full bg-accent/12">
                  <PlusIcon size={18} color={colors.accent} />
                </View>
              </Pressable>
            );
          })}
          {enable.isError ? (
            <Text className="text-sm text-danger">{tc.modules.error}</Text>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

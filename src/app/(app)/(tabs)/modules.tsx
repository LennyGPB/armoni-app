import { View } from "react-native";

import { useHome } from "@/home/model";
import { useT } from "@/i18n";
import { ModuleCards, useCards } from "@/modules/cards";
import { Discover } from "@/modules/discover";
import { ModulesHeader } from "@/modules/header";
import { MODULE_KEYS } from "@/onboarding/model";
import { Screen } from "@/ui/screen";
import { Skeleton } from "@/ui/skeleton";

/** Onglet Modules : les cartes des modules actifs, puis ceux à découvrir (tuiles à faire glisser). */
export default function ModulesTab() {
  const t = useT();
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
        {home.data && cards.data ? (
          <ModulesHeader
            active={cards.data.cards.map((card) => card.key)}
            others={others}
          />
        ) : (
          <Skeleton width={120} height={40} />
        )}
        <ModuleCards />
      </View>
      <Discover modules={others} />
    </Screen>
  );
}

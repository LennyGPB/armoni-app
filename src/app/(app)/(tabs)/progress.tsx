import { Text } from "react-native";

import { useT } from "@/i18n";
import { Block, Screen } from "@/ui/screen";

/** Onglet en construction (voir ARMONI-PLAN.md). */
export default function Tab() {
  const t = useT();
  return (
    <Screen title={t.tabs.progress}>
      <Block>
        <Text className="text-base text-soft">{t.placeholder}</Text>
      </Block>
    </Screen>
  );
}

import { Text, View } from "react-native";

import { useT } from "@/i18n";
import { Entity } from "@/ui/entity";

/** Le dump (phase 3) : saisie libre, analyse IA, validation. */
export default function DumpSheet() {
  const t = useT();
  return (
    <View className="flex-1 items-center justify-center gap-6 bg-bg/90 px-6">
      <Entity size="lg" lively />
      <Text className="font-display text-2xl text-fg">{t.tabs.dump}</Text>
      <Text className="text-center text-base text-muted">{t.placeholder}</Text>
    </View>
  );
}

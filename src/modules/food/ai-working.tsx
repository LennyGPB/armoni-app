import { Text, View } from "react-native";

import { Entity } from "@/ui/entity";

/** L'IA travaille : l'entité ondule à côté d'une phrase courte. */
export function AiWorking({ label }: { label: string }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      className="flex-row items-center gap-3 py-2"
    >
      <Entity size="sm" lively />
      <Text className="flex-1 text-base text-soft">{label}</Text>
    </View>
  );
}

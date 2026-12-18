import { Text, View } from "react-native";

import { BubbleIcon } from "@/ui/bubble-icon";
import { FoodIcon } from "@/ui/icons";

/** L'IA travaille : l'entité ondule à côté d'une phrase courte. */
export function AiWorking({ label }: { label: string }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      className="flex-row items-center gap-3 py-2"
    >
      <BubbleIcon tone="food" icon={FoodIcon} size={44} lively />
      <Text className="flex-1 text-base text-soft">{label}</Text>
    </View>
  );
}

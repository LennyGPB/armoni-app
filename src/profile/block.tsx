import type { ReactNode } from "react";
import { Text, View } from "react-native";

/** Contenu d'une feuille de réglage : son nom en grand, une phrase au besoin, puis le réglage. */
export function SheetBlock({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-5">
      <View className="gap-1.5">
        <Text
          accessibilityRole="header"
          className="font-display text-2xl text-fg"
        >
          {title}
        </Text>
        {hint ? <Text className="text-sm text-soft">{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

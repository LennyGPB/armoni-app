import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { BubbleIcon } from "@/ui/bubble-icon";
import type { IconComponent } from "@/ui/icons";

/** Bloc du profil : contour fin, sa petite bulle et son nom (même D.A. que l'accueil). */
export function ProfileBlock({
  title,
  icon,
  hint,
  aside,
  children,
}: {
  title: string;
  icon: IconComponent;
  hint?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="gap-4 rounded-4xl border border-fg/12 px-5 pb-5 pt-4">
      <View className="gap-1.5">
        <View className="flex-row items-center gap-2.5">
          <BubbleIcon tone="entity" icon={icon} size={36} />
          <Text
            accessibilityRole="header"
            className="flex-1 font-semibold text-sm text-accent"
          >
            {title}
          </Text>
          {aside}
        </View>
        {hint ? <Text className="text-sm text-muted">{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

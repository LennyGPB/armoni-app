import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { ModuleTone } from "@/theme/palette";

import { BubbleIcon } from "./bubble-icon";
import type { IconComponent } from "./icons";

/** Bloc au contour fin, avec la petite bulle 3D du module et un titre (D.A. des modules). */
export function ToneBlock({
  tone,
  icon,
  title,
  aside,
  children,
}: {
  tone: ModuleTone | "entity";
  icon: IconComponent;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="gap-3 rounded-4xl border border-fg/12 p-5">
      <View className="flex-row items-center gap-3">
        <BubbleIcon tone={tone} icon={icon} size={34} />
        <Text className="flex-1 text-base font-semibold text-fg">{title}</Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

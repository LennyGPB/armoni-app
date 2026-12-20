import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { ModuleTone } from "@/theme/palette";

import { BubbleIcon } from "./bubble-icon";
import type { IconComponent } from "./icons";

/** Titre à la couleur du bloc (chaînes complètes pour NativeWind). */
const TITLE: Record<ModuleTone | "entity", string> = {
  entity: "text-accent",
  read: "text-read",
  food: "text-food",
  trip: "text-trip",
  sport: "text-sport",
  routine: "text-routine",
  budget: "text-budget",
  mental: "text-mental",
  sleep: "text-sleep",
  pets: "text-pets",
  couple: "text-couple",
};

/** Bloc au contour fin, avec la petite bulle 3D du module et un titre (D.A. des modules). */
export function ToneBlock({
  tone,
  icon,
  title,
  aside,
  grow = false,
  children,
}: {
  tone: ModuleTone | "entity";
  icon: IconComponent;
  title: string;
  aside?: ReactNode;
  /** Prend toute la hauteur disponible (cartes côte à côte). */
  grow?: boolean;
  children: ReactNode;
}) {
  return (
    <View
      className="gap-2 rounded-4xl border border-fg/12 px-5 pb-3 pt-4"
      style={{ flexGrow: grow ? 1 : 0 }}
    >
      <View className="flex-row items-center gap-2.5">
        <BubbleIcon tone={tone} icon={icon} size={36} />
        <Text
          numberOfLines={1}
          className={`flex-1 font-semibold text-sm ${TITLE[tone]}`}
        >
          {title}
        </Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

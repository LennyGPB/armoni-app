import { Text, View } from "react-native";

import { MODULES, type ModuleKey } from "@/onboarding/model";
import type { ModuleTone } from "@/theme/palette";
import { useTheme } from "@/theme/theme";

/** Rayons « bulle » du web : trois coins ronds, un coin d'attache en bas à gauche. */
export const BUBBLE = {
  borderRadius: 32,
  borderBottomLeftRadius: 10,
} as const;
export const BUBBLE_SM = {
  borderRadius: 22,
  borderBottomLeftRadius: 8,
} as const;

/** Ton d'un module, neutre s'il n'y en a pas (« Général »). */
export const moduleTone = (module: string | null): ModuleTone | "neutral" =>
  module && module in MODULES ? MODULES[module as ModuleKey].tone : "neutral";

/** Petite étiquette teintée (module, statut), comme le Chip du web. */
export function Chip({
  label,
  tone,
}: {
  label: string;
  tone: ModuleTone | "accent" | "neutral";
}) {
  const { colors } = useTheme();
  const neutral = tone === "neutral";
  const color = neutral ? colors.soft : colors[tone];
  return (
    <View
      className={`h-7 max-w-full justify-center px-3 ${neutral ? "border border-fg/8 bg-surface" : ""}`}
      style={{
        ...BUBBLE_SM,
        ...(neutral ? {} : { backgroundColor: `${color}1f` }),
      }}
    >
      <Text numberOfLines={1} className="font-medium text-xs" style={{ color }}>
        {label}
      </Text>
    </View>
  );
}

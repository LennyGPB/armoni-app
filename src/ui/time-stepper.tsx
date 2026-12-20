import { Pressable, Text, View } from "react-native";

import { useTheme } from "@/theme/theme";

import { MinusIcon, PlusIcon, type IconComponent } from "./icons";

/** Une heure réglée par pas de 15 min : « − 07:30 + ». */
export function TimeStepper({
  label,
  value,
  onShift,
}: {
  label: string;
  value: string;
  onShift: (minutes: number) => void;
}) {
  const { colors } = useTheme();
  const step = (minutes: number, Icon: IconComponent) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${minutes > 0 ? "+" : ""}${minutes} min`}
      hitSlop={6}
      onPress={() => onShift(minutes)}
      className="size-10 items-center justify-center rounded-full bg-accent/10 active:opacity-60"
    >
      <Icon size={17} color={colors.accent} strokeWidth={2.4} />
    </Pressable>
  );
  return (
    <View className="flex-1 items-center gap-2">
      <Text numberOfLines={1} className="text-xs text-muted">
        {label}
      </Text>
      <View className="w-full flex-row items-center justify-between">
        {step(-15, MinusIcon)}
        <Text
          accessibilityLabel={`${label} ${value}`}
          className="font-display text-xl leading-7 text-fg"
        >
          {value}
        </Text>
        {step(15, PlusIcon)}
      </View>
    </View>
  );
}

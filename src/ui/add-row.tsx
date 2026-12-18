import { Pressable, Text, View } from "react-native";

import { useTheme } from "@/theme/theme";

import { CloseIcon, PlusIcon } from "./icons";

/** Dernière ligne d'une liste : « + Ajouter … ». */
export function AddRow({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3.5 py-2 active:opacity-60"
    >
      <View
        className="size-10 items-center justify-center rounded-full"
        style={{ backgroundColor: `${colors.accent}1f` }}
      >
        <PlusIcon size={16} color={colors.accent} strokeWidth={2.4} />
      </View>
      <Text className="text-base font-semibold text-accent">{label}</Text>
    </Pressable>
  );
}

/** Croix au bout d'une ligne : la retire. */
export function RemoveButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      onPress={onPress}
      className="pl-2"
    >
      <CloseIcon size={16} color={colors.muted} />
    </Pressable>
  );
}

import { useState, type ComponentRef, type Ref } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";

import { useTheme } from "@/theme/theme";

/** Champ texte : libellé au-dessus, contour qui s'allume au focus, message d'erreur dessous. */
export type TextFieldRef = ComponentRef<typeof TextInput>;

export function TextField({
  label,
  error,
  ref,
  ...props
}: TextInputProps & {
  label: string;
  error?: string | null;
  ref?: Ref<TextFieldRef>;
}) {
  {
    const { colors } = useTheme();
    const [focused, setFocused] = useState(false);
    return (
      <View className="gap-1.5">
        <Text className="font-medium text-sm text-soft">{label}</Text>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          {...props}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          className={`h-14 rounded-2xl border px-4 font-sans text-base text-fg ${
            error ? "border-danger" : focused ? "border-accent" : "border-fg/12"
          }`}
        />
        {error ? <Text className="text-sm text-danger">{error}</Text> : null}
      </View>
    );
  }
}

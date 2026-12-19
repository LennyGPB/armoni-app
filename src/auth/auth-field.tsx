import { useState, type ComponentRef, type ReactNode, type Ref } from "react";
import { TextInput, View, type TextInputProps } from "react-native";

import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { CheckIcon, type IconComponent } from "@/ui/icons";

/**
 * Champ de connexion : une pilule avec sa goutte à gauche, qui passe en coche quand la saisie
 * est bonne (`valid`). Le libellé sert d'indication dans le champ.
 */
export function AuthField({
  label,
  icon,
  valid = false,
  trailing,
  ref,
  ...props
}: TextInputProps & {
  label: string;
  icon: IconComponent;
  valid?: boolean;
  trailing?: ReactNode;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      className={`h-16 flex-row items-center gap-3 rounded-full border bg-surface pl-2.5 pr-5 ${
        focused ? "border-accent" : "border-fg/8"
      }`}
    >
      <BubbleIcon tone="entity" icon={valid ? CheckIcon : icon} size={44} />
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        className="h-full flex-1 font-sans text-base text-fg"
        // Web : pas de contour de focus du navigateur.
        style={{ outlineWidth: 0 }}
      />
      {trailing}
    </View>
  );
}

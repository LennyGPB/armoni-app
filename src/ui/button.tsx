import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";

type Variant = "primary" | "secondary" | "ghost";

const BOX: Record<Variant, string> = {
  primary: "bg-accent",
  secondary: "border border-fg/8 bg-surface",
  ghost: "",
};
const LABEL: Record<Variant, string> = {
  primary: "text-on-accent",
  secondary: "text-fg",
  ghost: "text-soft",
};

/** Bouton : rétrécit au toucher (ressort), petit retour haptique, état de chargement. */
export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  trailing,
  className,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  /** Élément après le libellé (ex. flèche). */
  trailing?: ReactNode;
  className?: string;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  const inactive = disabled || loading;

  return (
    // Android : classes et style animé sur un même composant → les classes sont perdues.
    // Le ressort vit sur une vue animée seule ; les classes sur des vues simples.
    <View className={className}>
      <Animated.View style={style}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: inactive, busy: loading }}
          disabled={inactive}
          onPressIn={() =>
            scale.set(withSpring(0.96, { damping: 18, stiffness: 400 }))
          }
          onPressOut={() =>
            scale.set(withSpring(1, { damping: 14, stiffness: 300 }))
          }
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPress();
          }}
          className={`h-14 flex-row items-center justify-center gap-2.5 rounded-full px-7 ${BOX[variant]} ${inactive && !loading ? "opacity-40" : ""}`}
        >
          {loading ? (
            <ActivityIndicator
              color={variant === "primary" ? colors.onAccent : colors.fg}
            />
          ) : (
            <View className="flex-row items-center gap-2.5">
              {icon}
              <Text className={`font-medium text-base ${LABEL[variant]}`}>
                {label}
              </Text>
              {trailing}
            </View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

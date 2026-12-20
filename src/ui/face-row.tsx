import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";
import { Face } from "./face";

const DROP = 46;

/** Des visages sur un fil, du plus dur au meilleur : on en touche un. */
export function FaceRow({
  levels,
  labels,
  value,
  onPick,
  color,
}: {
  /** Humeurs dessinées (1 à 5), dans l'ordre. */
  levels: readonly number[];
  labels: readonly string[];
  /** Position choisie (0 = première). */
  value: number | null;
  onPick: (index: number) => void;
  color: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      className="flex-row items-center justify-between self-stretch"
    >
      <View
        style={{
          position: "absolute",
          left: DROP / 2,
          right: DROP / 2,
          height: 6,
          borderRadius: 3,
          backgroundColor: mix(colors.bg, color, 0.28),
        }}
      />
      {levels.map((level, i) => (
        <FaceDrop
          key={level}
          level={level}
          label={labels[i]}
          on={value === i}
          color={color}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPick(i);
          }}
        />
      ))}
    </View>
  );
}

function FaceDrop({
  level,
  label,
  on,
  color,
  onPress,
}: {
  level: number;
  label: string;
  on: boolean;
  color: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const grow = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    grow.set(withSpring(on ? 1 : 0, { damping: 9, stiffness: 190 }));
  }, [grow, on]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + grow.get() * 0.24 }],
  }));
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      hitSlop={8}
      onPress={onPress}
    >
      <Animated.View style={style}>
        <View
          style={{
            width: DROP,
            height: DROP,
            alignItems: "center",
            justifyContent: "center",
            borderTopLeftRadius: DROP * 0.54,
            borderTopRightRadius: DROP * 0.45,
            borderBottomRightRadius: DROP * 0.52,
            borderBottomLeftRadius: DROP * 0.46,
            backgroundColor: on ? color : mix(colors.bg, color, 0.16),
          }}
        >
          <Face level={level} size={34} color={on ? colors.bg : color} />
        </View>
      </Animated.View>
    </Pressable>
  );
}

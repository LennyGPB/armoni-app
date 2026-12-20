import { useEffect } from "react";
import { Text, View } from "react-native";
import {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { MotionView } from "@/ui/motion";

const SIZE = 12;

/** Le mot de passe se remplit goutte à goutte, jusqu'au minimum demandé. */
export function PasswordBeads({
  length,
  min,
  label,
}: {
  length: number;
  min: number;
  label: string;
}) {
  const { colors } = useTheme();
  const done = length >= min;
  return (
    <View className="flex-row items-center gap-3 px-5">
      <View className="flex-row" style={{ gap: 6 }}>
        {Array.from({ length: min }, (_, i) => (
          <Bead key={i} on={i < length} />
        ))}
      </View>
      <Text
        className="flex-1 text-sm"
        style={{ color: done ? colors.accent : colors.muted }}
      >
        {label}
      </Text>
    </View>
  );
}

function Bead({ on }: { on: boolean }) {
  const { colors } = useTheme();
  const fill = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    fill.set(
      on
        ? withSpring(1, { damping: 9, stiffness: 260 })
        : withTiming(0, { duration: 120 }),
    );
  }, [on, fill]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: fill.get() }],
  }));
  const round = { width: SIZE, height: SIZE, borderRadius: SIZE / 2 };
  return (
    <View
      style={{ ...round, backgroundColor: mix(colors.bg, colors.fg, 0.14) }}
    >
      <MotionView
        style={[{ ...round, backgroundColor: colors.accent }, style]}
      />
    </View>
  );
}

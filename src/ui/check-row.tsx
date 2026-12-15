import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";

import { CheckIcon } from "./icons";

export function Pill({ label, tone }: { label: string; tone?: "danger" }) {
  return (
    <View
      className={`rounded-full px-2 py-0.5 ${tone === "danger" ? "bg-danger/12" : "bg-fg/6"}`}
    >
      <Text
        className={`text-xs font-semibold ${tone === "danger" ? "text-danger" : "text-muted"}`}
      >
        {label}
      </Text>
    </View>
  );
}

/** Ligne cochable : la pastille se remplit de la couleur du module, petit rebond + haptique. */
export function CheckRow({
  title,
  done,
  color,
  label,
  pills,
  onToggle,
}: {
  title: string;
  done: boolean;
  color: string;
  label: string;
  pills?: ReactNode;
  onToggle?: () => void;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      disabled={!onToggle}
      onPress={() => {
        scale.set(
          withSequence(withSpring(0.8, { duration: 120 }), withSpring(1)),
        );
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onToggle?.();
      }}
      className="flex-row items-center gap-3 py-2"
    >
      {/* Style animé seul sur la vue animée (Android perd sinon les classes). */}
      <Animated.View style={style}>
        <View
          style={
            done ? { borderColor: color, backgroundColor: color } : undefined
          }
          className="size-7 items-center justify-center rounded-full border-2 border-fg/15"
        >
          {done ? (
            <CheckIcon size={15} color="#ffffff" strokeWidth={3} />
          ) : null}
        </View>
      </Animated.View>
      <Text
        className={`flex-1 text-base ${done ? "text-muted line-through" : "text-fg"}`}
        numberOfLines={2}
      >
        {title}
      </Text>
      {pills}
    </Pressable>
  );
}

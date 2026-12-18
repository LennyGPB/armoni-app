import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";

import { mix } from "./bubble-icon";
import { Entity } from "./entity";
import { CheckIcon } from "./icons";

export function Pill({ label, tone }: { label: string; tone?: "danger" }) {
  return (
    <View
      className={`rounded-full px-2 py-0.5 ${tone === "danger" ? "bg-danger/12" : "bg-fg/6"}`}
    >
      <Text
        className={`text-xs font-medium ${tone === "danger" ? "text-danger" : "text-muted"}`}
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
        <BlobCheck color={color} done={done} />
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

/** Forme de goutte (miroir de `rounded-blob` du web), en points pour 28 pt. */
const BLOB = {
  borderTopLeftRadius: 16,
  borderTopRightRadius: 12,
  borderBottomRightRadius: 15,
  borderBottomLeftRadius: 13,
} as const;

/**
 * Case à cocher en petit blob (miroir de BlobCheck, fluid-web) : contour à la couleur du module ;
 * cochée, la matière de l'entité (teinte du module) la remplit, coche embossée.
 */
function BlobCheck({ color, done }: { color: string; done: boolean }) {
  const hex = /^#[0-9a-f]{6}$/i.test(color);
  if (!done)
    return (
      <View
        style={{
          ...BLOB,
          width: 28,
          height: 28,
          borderWidth: 2,
          borderColor: hex ? `${color}80` : color,
        }}
      />
    );
  return (
    <Entity
      size={28}
      fixed
      gradient={
        hex
          ? [mix(color, "#ffffff", 0.65), color, mix(color, "#000000", 0.45)]
          : [color, color, color]
      }
    >
      <View>
        <View style={{ position: "absolute", left: 1, top: 1 }}>
          <CheckIcon size={15} color="rgba(0,0,0,0.4)" strokeWidth={2.75} />
        </View>
        <CheckIcon size={15} color="#ffffff" strokeWidth={2.75} />
      </View>
    </Entity>
  );
}

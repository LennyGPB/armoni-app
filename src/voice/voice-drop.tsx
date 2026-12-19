import * as Haptics from "expo-haptics";
import { Linking, Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import { useVoiceT } from "@/i18n/voice-messages";
import { useTheme } from "@/theme/theme";
import { Entity } from "@/ui/entity";

import type { VoiceError } from "./use-dictation";

const DROP = 72;

/**
 * L'entité qui écoute : deux gouttes pâles gonflent derrière elle avec la voix. Au repos,
 * elle attend qu'on la touche.
 */
export function VoiceDrop({
  listening,
  error,
  volume,
  onPress,
}: {
  listening: boolean;
  error: VoiceError | null;
  volume: SharedValue<number>;
  onPress: () => void;
}) {
  const t = useVoiceT();
  const label = error ? t.errors[error] : listening ? t.listening : t.speak;
  return (
    <View className="items-center gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={listening ? t.stop : t.speak}
        accessibilityState={{ selected: listening }}
        hitSlop={8}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        className="items-center justify-center"
        style={{ width: DROP * 1.8, height: DROP * 1.5 }}
      >
        {listening ? (
          <>
            <Ripple volume={volume} reach={0.75} opacity={0.12} />
            <Ripple volume={volume} reach={0.4} opacity={0.2} />
          </>
        ) : null}
        <Entity key={listening ? "on" : "off"} size={DROP} lively={listening} />
      </Pressable>
      <Text
        accessibilityLiveRegion="polite"
        className={`text-center text-sm ${error ? "text-danger" : "text-soft"}`}
      >
        {label}
      </Text>
      {error === "denied" ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={10}
          onPress={() => void Linking.openSettings()}
        >
          <Text className="text-sm font-medium text-accent">{t.settings}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Ripple({
  volume,
  reach,
  opacity,
}: {
  volume: SharedValue<number>;
  reach: number;
  opacity: number;
}) {
  const { colors } = useTheme();
  const color = colors.accent;
  const style = useAnimatedStyle(() => {
    const v = volume.get();
    return {
      position: "absolute",
      width: DROP,
      height: DROP,
      backgroundColor: color,
      opacity,
      borderTopLeftRadius: DROP * 0.56,
      borderTopRightRadius: DROP * 0.44,
      borderBottomRightRadius: DROP * 0.53,
      borderBottomLeftRadius: DROP * 0.46,
      transform: [
        { rotate: `${reach * 60 + v * 14}deg` },
        { scale: 1.08 + v * reach },
      ],
    };
  });
  return <Animated.View style={style} />;
}

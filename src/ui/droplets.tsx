import { useEffect } from "react";
import { View } from "react-native";
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { MotionView } from "./motion";

/**
 * Éclaboussure : des gouttes partent du centre et s'évanouissent, une seule fois. À poser dans
 * une vue de `size` points (elles débordent), avec une `key` neuve pour la rejouer. Décorative.
 */
export function Droplets({
  size,
  color,
  count = 7,
  reach = 0.75,
  delay = 0,
}: {
  size: number;
  color: string;
  count?: number;
  /** Distance parcourue au-delà du bord, en parts de `size`. */
  reach?: number;
  delay?: number;
}) {
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(
      withDelay(
        delay,
        withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }),
      ),
    );
  }, [time, delay]);
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <Drop
          key={i}
          time={time}
          color={color}
          // Réparties en rond, un peu décalées : jamais un cercle parfait.
          angle={((i + 0.35 * Math.sin(i * 5.3)) / count) * Math.PI * 2 - 1.2}
          from={size * 0.3}
          to={size * (0.5 + reach * (0.65 + 0.35 * Math.cos(i * 2.4)))}
          size={Math.min(16, size * (0.18 + 0.07 * Math.sin(i * 3.1)))}
        />
      ))}
    </View>
  );
}

function Drop({
  time,
  color,
  angle,
  from,
  to,
  size,
}: {
  time: SharedValue<number>;
  color: string;
  angle: number;
  from: number;
  to: number;
  size: number;
}) {
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  const style = useAnimatedStyle(() => {
    const p = time.get();
    const far = from + (to - from) * p;
    return {
      opacity: p <= 0 || p >= 1 ? 0 : 1,
      transform: [
        { translateX: x * far },
        // Elles retombent un peu, comme de vraies gouttes.
        { translateY: y * far + size * p * p },
        { scale: 1 - p * p },
      ],
    };
  });
  return (
    <MotionView
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

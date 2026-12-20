import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { HeartIcon } from "@/ui/icons";
import { MotionView, swing, useClock } from "@/ui/motion";

const DROP = 92;
const HEIGHT = 112;
/** Au-delà, les gouttes sont aux deux bords. */
const FAR = 60;
/** Le jour même, elles se touchent et se mélangent un peu. */
const TOUCH = -16;

/**
 * Deux gouttes, reliées par un fil : plus la date approche, plus elles se rapprochent ; le jour
 * même, elles se touchent.
 */
export function TwoDrops({
  inDays,
  names,
}: {
  inDays: number;
  names: readonly [string | null, string | null];
}) {
  const { colors } = useTheme();
  const tone = colors.couple;
  const [width, setWidth] = useState(0);
  const room = Math.max(0, width - DROP * 2);
  const far = Math.min(1, Math.max(0, inDays) / FAR) ** 0.7;
  const gap = inDays <= 0 ? TOUCH : 14 + far * (room - 14);
  // Elles partent des bords et viennent à leur place.
  const space = useSharedValue(-1);
  useEffect(() => {
    if (width === 0) return;
    if (space.get() < 0) space.set(room);
    space.set(withDelay(260, withSpring(gap, { damping: 13, stiffness: 55 })));
  }, [gap, room, space, width]);
  const clock = useClock();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="justify-center"
      style={{ height: HEIGHT }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <>
          <View
            style={{
              position: "absolute",
              left: width / 2 - 40,
              top: HEIGHT / 2 - 5,
              width: 80,
              height: 10,
            }}
          >
            <Thread
              space={space}
              color={mix(colors.bg, tone, 0.45)}
              rest={80}
            />
          </View>
          <Side space={space} clock={clock} left center={width / 2}>
            <Letter name={names[0]} tone={mix(tone, "#ffffff", 0.3)} />
          </Side>
          <Side space={space} clock={clock} center={width / 2}>
            <Letter name={names[1]} tone={tone} />
          </Side>
        </>
      ) : null}
    </View>
  );
}

function Thread({
  space,
  color,
  rest,
}: {
  space: SharedValue<number>;
  color: string;
  rest: number;
}) {
  const style = useAnimatedStyle(() => {
    const length = Math.max(0, space.get()) + 24;
    return {
      transform: [
        { scaleX: length / rest },
        // Étiré, le fil s'affine.
        { scaleY: Math.max(0.5, 1.9 - length / 110) },
      ],
    };
  });
  return (
    <MotionView
      style={[{ width: rest, height: 10, backgroundColor: color }, style]}
    />
  );
}

function Side({
  space,
  clock,
  left = false,
  center,
  children,
}: {
  space: SharedValue<number>;
  clock: SharedValue<number>;
  left?: boolean;
  center: number;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    // Elles respirent l'une vers l'autre.
    const pull = swing(clock.get(), 2600) * 5;
    const half = space.get() / 2 - pull;
    return { transform: [{ translateX: left ? -half - DROP : half }] };
  });
  return (
    <MotionView
      style={[
        {
          position: "absolute",
          left: center,
          top: (HEIGHT - DROP) / 2,
          width: DROP,
          height: DROP,
        },
        style,
      ]}
    >
      {children}
    </MotionView>
  );
}

function Letter({ name, tone }: { name: string | null; tone: string }) {
  return (
    <Entity
      size={DROP}
      lively
      gradient={[mix(tone, "#ffffff", 0.6), tone, mix(tone, "#000000", 0.4)]}
    >
      {name ? (
        <Text
          className="font-display text-[34px] leading-[44px]"
          style={{ color: "rgba(255,255,255,0.95)" }}
        >
          {name.slice(0, 1).toUpperCase()}
        </Text>
      ) : (
        <HeartIcon size={34} color="rgba(255,255,255,0.95)" strokeWidth={2} />
      )}
    </Entity>
  );
}

import { useState } from "react";
import { View } from "react-native";
import { useAnimatedStyle } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { lap, MotionView, useClock } from "./motion";

/**
 * Liquide d'une carte (repris de fluid-web) : monte selon `fill` (0–100), deux vagues
 * décalées défilent en sens inverse au-dessus. À 0 %, seule la vague ondule en bas.
 * Calque décoratif, à placer dans un parent `overflow: hidden`.
 */
export function Liquid({ fill, color }: { fill: number; color: string }) {
  const [width, setWidth] = useState(0);
  // Presque plein : on garde la place des vagues, sinon le bord les coupe.
  const level = fill >= 100 ? 100 : Math.min(82, Math.max(0, fill));
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: `${level}%`,
          backgroundColor: `${color}1f`,
        }}
      >
        {/* Plein : une nappe unie. */}
        {width > 0 && level < 100 ? (
          <>
            <Wave
              width={width}
              color={color}
              opacity={0.25}
              height={20}
              duration={4500}
              reverse
              d="M0 4Q25 12 50 4T100 4T150 4T200 4V12H0Z"
            />
            <Wave
              width={width}
              color={color}
              opacity={0.15}
              height={16}
              duration={3000}
              d="M0 6Q25 0 50 6T100 6T150 6T200 6V12H0Z"
            />
          </>
        ) : null}
      </View>
    </View>
  );
}

function Wave({
  width,
  color,
  opacity,
  height,
  duration,
  reverse = false,
  d,
}: {
  width: number;
  color: string;
  opacity: number;
  height: number;
  duration: number;
  reverse?: boolean;
  d: string;
}) {
  const clock = useClock();
  const style = useAnimatedStyle(() => {
    const shift = lap(clock.get(), duration);
    return {
      transform: [{ translateX: -width * (reverse ? 1 - shift : shift) }],
    };
  });
  return (
    <MotionView
      style={[
        {
          position: "absolute",
          left: 0,
          bottom: "100%",
          marginBottom: -1,
          width: width * 2,
          height,
          opacity,
        },
        style,
      ]}
    >
      <Svg
        width={width * 2}
        height={height}
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
      >
        <Path d={d} fill={color} />
      </Svg>
    </MotionView>
  );
}

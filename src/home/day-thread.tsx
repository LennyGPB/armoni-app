import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const HEIGHT = 84;
const BEAD = 24;
const MAX_BEADS = 6;
/** Le fil naît sous l'entité, posée juste à gauche. */
const START = -30;
const STEP = 4;

/** Le fil ondulé, échantillonné : son tracé et la longueur parcourue jusqu'à chaque perle. */
function wave(width: number, beads: number) {
  const end = width - BEAD / 2 - 2;
  const y = (x: number) =>
    HEIGHT / 2 + 13 * Math.sin((x / Math.max(1, end)) * Math.PI * 2);
  const stops = Array.from({ length: beads }, (_, i) => {
    const x = (end * (i + 1)) / beads;
    return { x, y: y(x), at: 0 };
  });
  let d = `M${START} ${y(START)}`;
  let length = 0;
  let px = START;
  let next = 0;
  while (px < end) {
    const x = Math.min(end, px + STEP);
    length += Math.hypot(x - px, y(x) - y(px));
    d += `L${x.toFixed(1)} ${y(x).toFixed(1)}`;
    while (next < beads && stops[next].x <= x + 0.01) stops[next++].at = length;
    px = x;
  }
  return { d, length, stops };
}

/**
 * La journée en un fil : une perle par chose à faire. À chaque case cochée, le liquide sort
 * de l'entité et gagne la perle suivante. Tout est fait : les perles sautent l'une après l'autre.
 */
export function DayThread({
  done,
  total,
  cheer,
}: {
  done: number;
  total: number;
  /** Change à chaque journée bouclée : relance la ola. */
  cheer: number;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const beads = Math.min(total, MAX_BEADS);
  const filled =
    total <= MAX_BEADS ? done : Math.floor((done / total) * MAX_BEADS);
  const { d, length, stops } = wave(width, beads);
  const target = filled > 0 ? stops[filled - 1].at : 0;

  const reach = useSharedValue(0);
  useEffect(() => {
    if (width === 0) return;
    reach.set(
      withTiming(target, { duration: 650, easing: Easing.inOut(Easing.cubic) }),
    );
  }, [reach, target, width]);
  const liquid = useAnimatedProps(() => ({
    strokeDashoffset: length - reach.get(),
  }));

  return (
    <View
      style={{ flex: 1, height: HEIGHT }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <>
          <Svg
            pointerEvents="none"
            width={width - START}
            height={HEIGHT}
            viewBox={`${START} 0 ${width - START} ${HEIGHT}`}
            style={{ position: "absolute", left: START, top: 0 }}
          >
            <Path
              d={d}
              fill="none"
              stroke={mix(colors.bg, colors.fg, 0.16)}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <AnimatedPath
              d={d}
              fill="none"
              stroke={colors.accent}
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[length, length]}
              animatedProps={liquid}
            />
          </Svg>
          {stops.map((stop, i) => (
            <View
              key={i}
              style={{
                position: "absolute",
                left: stop.x - BEAD / 2,
                top: stop.y - BEAD / 2,
              }}
            >
              <Bead on={i < filled} cheer={cheer} index={i} />
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

function Bead({
  on,
  cheer,
  index,
}: {
  on: boolean;
  cheer: number;
  index: number;
}) {
  const { colors } = useTheme();
  const full = useSharedValue(0);
  useEffect(() => {
    // La perle se gonfle quand le liquide l'atteint.
    full.set(
      on
        ? withDelay(420, withSpring(1, { damping: 8, stiffness: 190 }))
        : withTiming(0, { duration: 180 }),
    );
  }, [full, on]);
  const hop = useSharedValue(0);
  useEffect(() => {
    if (cheer === 0) return;
    hop.set(
      withDelay(
        700 + index * 80,
        withSequence(
          withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 7, stiffness: 220 }),
        ),
      ),
    );
  }, [hop, cheer, index]);
  const accent = colors.accent;
  const fill = useAnimatedStyle(() => ({
    width: BEAD,
    height: BEAD,
    borderRadius: BEAD / 2,
    backgroundColor: accent,
    opacity: full.get() > 0.02 ? 1 : 0,
    transform: [
      { translateY: -16 * hop.get() },
      { scale: Math.max(0, full.get()) },
    ],
  }));
  return (
    <View
      style={{
        width: BEAD,
        height: BEAD,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          width: BEAD - 4,
          height: BEAD - 4,
          borderRadius: BEAD / 2,
          borderWidth: 2,
          borderColor: mix(colors.bg, colors.fg, 0.3),
          backgroundColor: colors.bg,
        }}
      />
      <Animated.View style={fill} />
    </View>
  );
}

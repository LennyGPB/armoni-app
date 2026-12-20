import { useIsFocused } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import Svg, {
  Ellipse,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

import { Logo } from "@/ui/logo";
import { calm, lap, MotionView, swing, useClock } from "@/ui/motion";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

const SIZE = 128;
/** Du bord de l'en-tête au haut du logo. */
const DROP = 58;
const WIDTH = 260;
const MID = WIDTH / 2;
const CENTER = DROP + SIZE / 2;
/** Le col entre dans le logo : sa fin est cachée dessous. */
const INSIDE = SIZE * 0.39;

/** Le filet : large contre l'en-tête, fin au milieu, évasé en entrant dans le logo. */
function neckPath(e: number) {
  "worklet";
  // Plus il s'étire, plus il s'affine.
  const n = Math.min(12, Math.max(3.5, 400 / (e + 1)));
  const at = (x: number, y: number) =>
    `${Math.round((MID + x) * 10) / 10} ${Math.round(y * 10) / 10}`;
  return (
    `M${at(-96, 0)}C${at(-34, 0)} ${at(-n, e * 0.12)} ${at(-n, e * 0.5)}` +
    `C${at(-n, e * 0.76)} ${at(-n - 4, e * 0.86)} ${at(-21, e)}` +
    `L${at(21, e)}` +
    `C${at(n + 4, e * 0.86)} ${at(n, e * 0.76)} ${at(n, e * 0.5)}` +
    `C${at(n, e * 0.12)} ${at(34, 0)} ${at(96, 0)}Z`
  );
}

/**
 * Le logo pend de l'en-tête comme une goutte : il en tombe à l'arrivée sur l'écran, rebondit au
 * bout de son filet de liquide, et une perle descend le nourrir de temps en temps. Décoratif.
 * À poser en tête d'un `Screen` (il annule sa marge du haut pour toucher l'en-tête).
 */
export function HangingLogo() {
  const focused = useIsFocused();
  const clock = useClock();
  const fall = useSharedValue(0);
  useEffect(() => {
    fall.set(
      focused
        ? withDelay(120, withSpring(1, { damping: 9, stiffness: 90 }))
        : 0,
    );
  }, [fall, focused]);

  const center = useDerivedValue(
    () => CENTER * fall.get() + (swing(calm(clock.get()), 2600) - 0.5) * 9,
  );
  const scale = useDerivedValue(() => 0.35 + 0.65 * Math.min(1, fall.get()));
  const end = useDerivedValue(() =>
    Math.max(1, center.get() - INSIDE * scale.get()),
  );

  const neck = useAnimatedProps(() => ({ d: neckPath(end.get()) }));
  const bead = useAnimatedProps(() => {
    const t = Math.min(1, lap(calm(clock.get()), 3800) * 2.6);
    return { cy: -18 + (end.get() + 24) * t * t };
  });
  const body = useAnimatedStyle(() => ({
    transform: [
      { translateY: center.get() - SIZE / 2 },
      { scale: scale.get() },
    ],
  }));

  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ width: WIDTH, height: DROP + SIZE, marginTop: -24 }}
    >
      <Svg
        width={WIDTH}
        height={DROP + SIZE / 2}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        <Defs>
          <LinearGradient
            id="filet"
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={0}
            x2={0}
            y2={DROP + 10}
          >
            <Stop offset={0} stopColor="#028a52" />
            <Stop offset={0.55} stopColor="#2cbd83" />
            <Stop offset={1} stopColor="#82fcc4" />
          </LinearGradient>
        </Defs>
        <AnimatedPath fill="url(#filet)" animatedProps={neck} />
        <AnimatedEllipse
          cx={MID}
          rx={8}
          ry={15}
          fill="url(#filet)"
          animatedProps={bead}
        />
      </Svg>
      <MotionView
        style={[{ position: "absolute", left: MID - SIZE / 2, top: 0 }, body]}
      >
        <Logo size={SIZE} lively />
      </MotionView>
    </View>
  );
}

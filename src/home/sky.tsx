import { useEffect } from "react";
import { View } from "react-native";
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { MoonIcon, SparkIcon, SunIcon } from "@/ui/icons";
import { Logo } from "@/ui/logo";
import { STOPS } from "@/ui/logo-shape";
import { calm, MotionView, swing, useClock } from "@/ui/motion";

export const SKY_SIZE = 84;
/** Place au-dessus du logo, pour l'astre à son zénith. */
export const SKY_TOP = 26;
const STAR = 32;
/** Du centre du logo à celui de l'astre. */
const REACH = 60;
/** L'arc parcouru (degrés, 0 = à droite) : la droite reste libre pour le fil de la journée. */
const RISE = -128;
const SET = -42;

/** Où en est l'astre : le soleil de 6 h à 18 h, la lune de 18 h à 6 h. */
function skyAt(date: Date) {
  const hour = date.getHours() + date.getMinutes() / 60;
  const sun = hour >= 6 && hour < 18;
  const gone = ((hour - (sun ? 6 : 18) + 24) % 24) / 12;
  return { sun, angle: RISE + (SET - RISE) * gone };
}

/**
 * Le logo et son astre : une goutte qui sort de lui, encore tenue par un col de liquide, et
 * avance autour de lui avec l'heure. Tout est fait : elle devient une étincelle.
 */
export function Sky({ all }: { all: boolean }) {
  const { sun, angle } = skyAt(new Date());
  const kind = all ? "spark" : sun ? "sun" : "moon";
  return (
    <View style={{ width: SKY_SIZE, height: SKY_SIZE }}>
      <Star key={kind} kind={kind} angle={angle} />
      <Logo size={SKY_SIZE} lively />
    </View>
  );
}

const LOOK = {
  sun: { icon: SunIcon, tone: "budget" },
  moon: { icon: MoonIcon, tone: "sleep" },
  spark: { icon: SparkIcon, tone: "entity" },
} as const;

/** Le bras entier tourne autour du logo : le col et la goutte sont des dessins fixes. */
function Star({ kind, angle }: { kind: keyof typeof LOOK; angle: number }) {
  const { colors } = useTheme();
  const { icon, tone } = LOOK[kind];
  const tint = tone === "entity" ? colors.entityTint : colors[tone];
  const rim = STOPS[STOPS.length - 1][1];

  const clock = useClock();
  const out = useSharedValue(0);
  const turn = useSharedValue(RISE);
  useEffect(() => {
    out.set(withDelay(250, withSpring(1, { damping: 9, stiffness: 120 })));
  }, [out]);
  useEffect(() => {
    turn.set(
      withDelay(
        250,
        withTiming(angle, { duration: 1100, easing: Easing.out(Easing.cubic) }),
      ),
    );
  }, [turn, angle]);

  const arm = useAnimatedStyle(() => {
    const sway = (swing(calm(clock.get()), 3600) - 0.5) * 7;
    return {
      transform: [
        { rotate: `${turn.get() + sway}deg` },
        { scale: 0.35 + 0.65 * out.get() },
      ],
    };
  });
  // Le pictogramme reste droit.
  const upright = useAnimatedStyle(() => {
    const sway = (swing(calm(clock.get()), 3600) - 0.5) * 7;
    return { transform: [{ rotate: `${-turn.get() - sway}deg` }] };
  });

  const mid = SKY_SIZE / 2;
  return (
    <MotionView
      pointerEvents="none"
      style={[{ position: "absolute", width: SKY_SIZE, height: SKY_SIZE }, arm]}
    >
      <Svg
        width={24}
        height={36}
        viewBox="32 -18 24 36"
        style={{ position: "absolute", left: mid + 32, top: mid - 18 }}
      >
        <Defs>
          <LinearGradient id="neck" x1="0" y1="0" x2="1" y2="0">
            <Stop offset={0.2} stopColor={rim} />
            <Stop offset={0.8} stopColor={tint} />
          </LinearGradient>
        </Defs>
        <Path
          d="M32 -12C38 -7 45 -5 53 -11L53 11C45 5 38 7 32 12Z"
          fill="url(#neck)"
        />
      </Svg>
      <MotionView
        style={[
          {
            position: "absolute",
            left: mid + REACH - STAR / 2,
            top: mid - STAR / 2,
          },
          upright,
        ]}
      >
        <BubbleIcon tone={tone} icon={icon} size={STAR} />
      </MotionView>
    </MotionView>
  );
}

import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedProps,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import Svg, { Defs, Path, RadialGradient, Stop } from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { LOGO_RADIUS } from "@/ui/logo";
import {
  bodyPath,
  contour,
  GLOW,
  MARK,
  markPath,
  STOPS,
} from "@/ui/logo-shape";
import { calm, useClock } from "@/ui/motion";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SIZE = 196;
const R = SIZE * LOGO_RADIUS;
const TOP = -Math.PI / 2;
const TURN = Math.PI * 2;

/** Hauteur de la surface à l'abscisse `x`. */
function surfaceAt(x: number, s: number, level: number, phase: number) {
  "worklet";
  if (level >= 1) return -R * 2;
  // Presque plein, la vague se calme.
  const wave = R * 0.06 * Math.min(1, (1 - level) * 8);
  return R * (1 - 2 * level) + wave * Math.sin((x / R) * 2.8 + s * 1.6 + phase);
}

/** Où le bord de la goutte entre dans le liquide, en tournant depuis le haut (`way` : sens). */
function shore(s: number, level: number, phase: number, way: 1 | -1) {
  "worklet";
  const step = TURN / 40;
  let dry = 0;
  for (let t = 0; t <= TURN; t += step) {
    let low = dry;
    let high = t;
    for (let k = 0; k < 7; k++) {
      // Premier tour : le point lui-même ; ensuite, on resserre entre sec et mouillé.
      const m = k === 0 ? t : (low + high) / 2;
      const a = TOP + way * m;
      const r = contour(a, s, 1) * R;
      const wet =
        Math.sin(a) * r >= surfaceAt(Math.cos(a) * r, s, level, phase);
      if (k === 0 && !wet) break;
      if (wet) high = m;
      else low = m;
      if (k === 6) return high;
    }
    dry = t;
  }
  return -1;
}

/** Le liquide : le bord de la goutte d'une rive à l'autre, puis la vague. Un seul tracé, sans masque. */
function liquidPath(time: number, level: number, phase: number) {
  "worklet";
  const s = time / 1000;
  const right = shore(s, level, phase, 1);
  if (right < 0) return "M0 0";
  const from = TOP + right;
  const to = TOP + TURN - shore(s, level, phase, -1);
  let d = "";
  let first = 0;
  let x = 0;
  for (let i = 0; i <= 56; i++) {
    const a = from + ((to - from) * i) / 56;
    const r = contour(a, s, 1) * R;
    x = Math.cos(a) * r;
    if (i === 0) first = x;
    d += `${i ? "L" : "M"}${Math.round(x * 10) / 10} ${Math.round(Math.sin(a) * r * 10) / 10}`;
  }
  if (level < 1)
    for (let i = 1; i < 20; i++) {
      const at = x + ((first - x) * i) / 20;
      d += `L${Math.round(at * 10) / 10} ${Math.round(surfaceAt(at, s, level, phase) * 10) / 10}`;
    }
  return `${d}Z`;
}

/** Le niveau : le logo se remplit d'XP jusqu'au suivant. Vide, il n'est que du verre sombre. */
export function LevelLogo({ ratio, label }: { ratio: number; label: string }) {
  const { colors } = useTheme();
  const fill = Math.min(1, Math.max(0, ratio));
  const clock = useClock();
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(
      withDelay(
        250,
        // Toujours un fond de liquide ; à ras bord seulement au dernier niveau.
        withSpring(fill >= 1 ? 1.1 : 0.06 + fill * 0.86, {
          damping: 13,
          stiffness: 38,
        }),
      ),
    );
  }, [rise, fill]);

  const body = useDerivedValue(() => bodyPath(calm(clock.get()), 1, R));
  const glass = useAnimatedProps(() => ({ d: body.get() }));
  const edge = useAnimatedProps(() => ({ d: body.get() }));
  const back = useAnimatedProps(() => ({
    d: liquidPath(calm(clock.get()), rise.get() + 0.025, 2.4),
  }));
  const front = useAnimatedProps(() => ({
    d: liquidPath(calm(clock.get()), rise.get(), 0),
  }));
  const sign = useAnimatedProps(() => ({
    d: markPath(calm(clock.get()), 1, R, false),
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fill * 100) }}
    >
      <Svg
        width={SIZE}
        height={SIZE}
        viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
      >
        <Defs>
          <RadialGradient
            id="level"
            gradientUnits="userSpaceOnUse"
            cx={GLOW.cx * R}
            cy={GLOW.cy * R}
            fx={GLOW.cx * R}
            fy={GLOW.cy * R}
            r={GLOW.r * R}
          >
            {STOPS.map(([offset, color]) => (
              <Stop key={offset} offset={offset} stopColor={color} />
            ))}
          </RadialGradient>
        </Defs>
        {/* Assez sombre, même en thème clair, pour que le signe blanc se lise. */}
        <AnimatedPath
          fill={mix(colors.bg, "#00452a", colors.bg === "#000000" ? 0.5 : 0.8)}
          animatedProps={glass}
        />
        <AnimatedPath fill="#2cbd83" fillOpacity={0.5} animatedProps={back} />
        <AnimatedPath fill="url(#level)" animatedProps={front} />
        <AnimatedPath
          fill="none"
          stroke="#62e8aa"
          strokeOpacity={0.7}
          strokeWidth={1.5}
          animatedProps={edge}
        />
        <AnimatedPath fill={MARK} animatedProps={sign} />
      </Svg>
    </View>
  );
}

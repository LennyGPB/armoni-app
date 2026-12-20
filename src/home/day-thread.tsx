import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeOut,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { MODULES, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { ListIcon, MoonIcon, SparkIcon, SunIcon } from "@/ui/icons";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const HEIGHT = 84;
const BEAD = 28;
const EMPTY = 18;
/** L'astre, au bout du fil. */
const STAR = 44;
const MAX_BEADS = 6;
/** Le fil naît sous le logo, posé juste à gauche. */
const START = -30;
const STEP = 4;
const LIQUID = 9;
/** Vert du bord du logo : le liquide en sort. */
const SOURCE = "#62e8aa";

/** Le fil ondulé, échantillonné : son tracé et la longueur parcourue jusqu'à chaque étape. */
function wave(width: number, beads: number) {
  const end = width - STAR / 2;
  const y = (x: number) =>
    HEIGHT / 2 + 13 * Math.sin((x / Math.max(1, end)) * Math.PI * 2);
  // Les perles, puis l'astre.
  const stops = Array.from({ length: beads + 1 }, (_, i) => {
    const x = (end * (i + 1)) / (beads + 1);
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
    while (next < stops.length && stops[next].x <= x + 0.01)
      stops[next++].at = length;
    px = x;
  }
  // Le col : évasé contre le logo, il s'affine jusqu'à l'épaisseur du fil.
  const top: string[] = [];
  const bottom: string[] = [];
  for (let x = -14; x <= 22; x += 3) {
    const k = 1 - (x + 14) / 36;
    const half = 1.5 + 17 * k * k * k;
    top.push(`${x} ${(y(x) - half).toFixed(1)}`);
    bottom.unshift(`${x} ${(y(x) + half).toFixed(1)}`);
  }
  return { d, length, stops, end, neck: `M${[...top, ...bottom].join("L")}Z` };
}

/**
 * La journée en un fil, du logo à l'astre du moment (soleil, lune). Chaque chose cochée fait
 * avancer le liquide jusqu'à la perle suivante, qui prend la couleur et l'icône de son module.
 * Tout est fait : il atteint l'astre, qui devient une étincelle, et les perles sautent.
 */
export function DayThread({
  done,
  total,
  cheer,
}: {
  /** Module de chaque chose faite. */
  done: (ModuleKey | null)[];
  total: number;
  /** Change à chaque journée bouclée : relance la ola. */
  cheer: number;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const beads = Math.min(total, MAX_BEADS);
  const all = done.length === total;
  const filled =
    total <= MAX_BEADS
      ? done.length
      : Math.floor((done.length / total) * MAX_BEADS);
  // Plus de choses que de perles : elles se partagent ce qui est fait.
  const looks = Array.from({ length: filled }, (_, i) => {
    const key = done[Math.floor((i * done.length) / filled)];
    const def = key ? MODULES[key] : null;
    return {
      tone: def?.tone ?? ("entity" as const),
      icon: def?.icon ?? ListIcon,
      color: def ? colors[def.tone] : colors.accent,
    };
  });
  const hour = new Date().getHours();
  const sun = hour >= 6 && hour < 18;
  const star = all
    ? ({ key: "spark", tone: "entity", icon: SparkIcon } as const)
    : sun
      ? ({ key: "sun", tone: "budget", icon: SunIcon } as const)
      : ({ key: "moon", tone: "sleep", icon: MoonIcon } as const);

  const { d, length, stops, end, neck } = wave(width, beads);
  const target = all ? length : filled > 0 ? stops[filled - 1].at : 0;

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
            <Defs>
              <LinearGradient
                id="day"
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={0}
                x2={end}
                y2={0}
              >
                {[
                  <Stop key="source" offset={0} stopColor={SOURCE} />,
                  ...looks.map((look, i) => (
                    <Stop
                      key={i}
                      offset={stops[i].x / end}
                      stopColor={look.color}
                    />
                  )),
                  <Stop
                    key="end"
                    offset={1}
                    stopColor={
                      all ? colors.accent : (looks.at(-1)?.color ?? SOURCE)
                    }
                  />,
                ]}
              </LinearGradient>
            </Defs>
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
              stroke="url(#day)"
              strokeWidth={LIQUID}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[length, length]}
              animatedProps={liquid}
            />
            <Path d={neck} fill="url(#day)" />
          </Svg>
          {stops.slice(0, beads).map((stop, i) => (
            <Spot key={i} x={stop.x} y={stop.y} size={BEAD}>
              <Hop cheer={cheer} index={i}>
                <Bead look={looks[i]} />
              </Hop>
            </Spot>
          ))}
          <Spot x={stops[beads].x} y={stops[beads].y} size={STAR}>
            <Hop cheer={cheer} index={beads}>
              {/* L'ancien astre reste jusqu'à l'arrivée du liquide. */}
              <Animated.View
                key={star.key}
                entering={ZoomIn.delay(all ? 520 : 0).springify()}
                exiting={FadeOut.delay(480).duration(160)}
                style={{ position: "absolute" }}
              >
                <BubbleIcon tone={star.tone} icon={star.icon} size={STAR} />
              </Animated.View>
            </Hop>
          </Spot>
        </>
      ) : null}
    </View>
  );
}

function Spot({
  x,
  y,
  size,
  children,
}: {
  x: number;
  y: number;
  size: number;
  children: ReactNode;
}) {
  return (
    <View
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
      }}
    >
      {children}
    </View>
  );
}

/** La ola : un petit saut, l'un après l'autre. */
function Hop({
  cheer,
  index,
  children,
}: {
  cheer: number;
  index: number;
  children: ReactNode;
}) {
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
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -16 * hop.get() }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

type Look = {
  tone: React.ComponentProps<typeof BubbleIcon>["tone"];
  icon: React.ComponentProps<typeof BubbleIcon>["icon"];
};

/** Vide : un petit anneau. Atteinte par le liquide, elle se gonfle à la couleur du module. */
function Bead({ look }: { look: Look | undefined }) {
  const { colors } = useTheme();
  const on = !!look;
  const full = useSharedValue(0);
  useEffect(() => {
    full.set(
      on
        ? withDelay(420, withSpring(1, { damping: 8, stiffness: 190 }))
        : withTiming(0, { duration: 180 }),
    );
  }, [full, on]);
  const fill = useAnimatedStyle(() => ({
    transform: [{ scale: Math.max(0, full.get()) }],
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
          width: EMPTY,
          height: EMPTY,
          borderRadius: EMPTY / 2,
          borderWidth: 2,
          borderColor: mix(colors.bg, colors.fg, 0.3),
          backgroundColor: colors.bg,
        }}
      />
      {look ? (
        <Animated.View style={fill}>
          <BubbleIcon tone={look.tone} icon={look.icon} size={BEAD} />
        </Animated.View>
      ) : null}
    </View>
  );
}

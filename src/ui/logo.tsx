import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Defs, G, Path, RadialGradient, Stop } from "react-native-svg";

import {
  bodyPath,
  GLOW,
  MARK,
  markPath,
  RIMS,
  signPose,
  SMALL_RIMS,
  STOPS,
} from "./logo-shape";
import { calm, MotionView, useClock } from "./motion";

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Rayon moyen du logo dans son carré : les vagues du contour tiennent dedans. */
export const LOGO_RADIUS = 0.465;

/**
 * Le logo Armoni, vivant : la goutte verte ondule, les deux gouttes blanches battent, regardent
 * de côté et clignent. Toujours vert, quel que soit l'accent choisi : c'est la marque.
 * `lively` : il parle ou écoute. `still` : immobile (petits logos répétés).
 */
export function Logo({
  size,
  lively = false,
  still = false,
  mark,
}: {
  size: number;
  lively?: boolean;
  still?: boolean;
  /** Opacité des gouttes blanches : elles s'effacent quand un pictogramme prend leur place. */
  mark?: SharedValue<number>;
}) {
  const r = size * LOGO_RADIUS;
  const small = size < 90;
  // Petit et toujours à l'écran (en-tête, barre du bas) : deux dessins fixes qu'on ne fait que
  // déplacer et étirer. Redessiner le contour à chaque image coûterait, pour un effet invisible.
  if (small && !still && !mark)
    return <Small size={size} energy={lively ? 1.8 : 1} />;
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Drawing size={size}>
        {still ? (
          <>
            <Path d={bodyPath(0, 1, r)} fill="url(#logo)" />
            {(small ? SMALL_RIMS : RIMS).map((rim) => (
              <Path key={rim.width} d={bodyPath(0, 1, r)} {...inset(rim, r)} />
            ))}
            <Path d={markPath(0, 1, r, small)} fill={MARK} />
          </>
        ) : (
          <Living r={r} small={small} energy={lively ? 1.8 : 1} mark={mark} />
        )}
      </Drawing>
    </View>
  );
}

/** Le plan du logo : centre (0, 0), et sa matière. */
function Drawing({ size, children }: { size: number; children: ReactNode }) {
  const r = size * LOGO_RADIUS;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
    >
      <Defs>
        <RadialGradient
          id="logo"
          gradientUnits="userSpaceOnUse"
          cx={GLOW.cx * r}
          cy={GLOW.cy * r}
          fx={GLOW.cx * r}
          fy={GLOW.cy * r}
          r={GLOW.r * r}
        >
          {STOPS.map(([offset, color]) => (
            <Stop key={offset} offset={offset} stopColor={color} />
          ))}
        </RadialGradient>
      </Defs>
      {children}
    </Svg>
  );
}

function Small({ size, energy }: { size: number; energy: number }) {
  const clock = useClock();
  const r = size * LOGO_RADIUS;
  const body = useAnimatedStyle(() => {
    const s = calm(clock.get()) / 1000;
    return {
      transform: [
        { rotate: `${Math.sin(s * 0.8) * 9 * energy}deg` },
        { scaleX: 1 + Math.sin(s * 1.7) * 0.025 * energy },
        { scaleY: 1 - Math.sin(s * 1.7 + 0.5) * 0.025 * energy },
      ],
    };
  });
  const sign = useAnimatedStyle(() => {
    const { look, speed, blink, beat } = signPose(calm(clock.get()), energy);
    return {
      transform: [
        { translateX: look * 0.2 * r },
        { scaleX: 1 + speed * 0.1 },
        { scaleY: blink * (1 + beat) },
      ],
    };
  });
  const box = { width: size, height: size };
  return (
    <View style={box} pointerEvents="none">
      <MotionView style={[box, body]}>
        <Drawing size={size}>
          <Path d={bodyPath(0, 1, r)} fill="url(#logo)" />
          {SMALL_RIMS.map((rim) => (
            <Path key={rim.width} d={bodyPath(0, 1, r)} {...inset(rim, r)} />
          ))}
        </Drawing>
      </MotionView>
      <MotionView style={[box, { position: "absolute" }, sign]}>
        <Drawing size={size}>
          <Path d={markPath(0, 1, r, true)} fill={MARK} />
        </Drawing>
      </MotionView>
    </View>
  );
}

/** Un trait de lumière, rentré dans la goutte pour ne jamais en dépasser. */
function inset(
  rim: { width: number; color: string; opacity: number },
  r: number,
) {
  const scale = 1 - rim.width / 2;
  return {
    fill: "none",
    stroke: rim.color,
    strokeOpacity: rim.opacity,
    strokeWidth: (rim.width * r) / scale,
    transform: [{ scale }],
  };
}

function Living({
  r,
  small,
  energy,
  mark,
}: {
  r: number;
  small: boolean;
  energy: number;
  mark?: SharedValue<number>;
}) {
  const clock = useClock();
  const body = useDerivedValue(() => bodyPath(calm(clock.get()), energy, r));
  const sign = useDerivedValue(() =>
    markPath(calm(clock.get()), energy, r, small),
  );
  return (
    <>
      <Shape d={body} fill="url(#logo)" />
      <G>
        {(small ? SMALL_RIMS : RIMS).map((rim) => (
          <Shape key={rim.width} d={body} {...inset(rim, r)} />
        ))}
      </G>
      <Shape d={sign} fill={MARK} shown={mark} />
    </>
  );
}

function Shape({
  d,
  shown,
  ...props
}: { d: SharedValue<string>; shown?: SharedValue<number> } & Omit<
  React.ComponentProps<typeof Path>,
  "d"
>) {
  const animated = useAnimatedProps(() => ({
    d: d.get(),
    opacity: shown ? Math.min(1, Math.max(0, shown.get())) : 1,
  }));
  return <AnimatedPath {...props} animatedProps={animated} />;
}

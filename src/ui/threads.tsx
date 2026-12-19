import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Circle, Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Boîte mesurée d'un élément, relative à son conteneur. */
export type Box = { x: number; y: number; w: number; h: number };

/**
 * Fil liquide entre deux éléments : il se dessine d'un trait à son apparition,
 * avec une goutte au milieu qui respire deux fois, puis se pose (une animation sans fin par
 * fil rend le défilement saccadé). Ses extrémités passent sous les éléments
 * (opaques), qui semblent ainsi reliés par la matière. À placer dans un <Svg>.
 */
export function Thread({
  from,
  to,
  color,
  width = 9,
  bend = 0,
  animate = true,
  opacity = 1,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  color: string;
  width?: number;
  /** Courbure perpendiculaire (points). */
  bend?: number;
  /** false : déjà dessiné (état initial, sans animation). */
  animate?: boolean;
  opacity?: number;
}) {
  const progress = useSharedValue(animate ? 0 : 1);
  const breath = useSharedValue(0);

  useEffect(() => {
    if (animate) {
      progress.set(
        withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }),
      );
    }
    // Déjà là à l'arrivée : immobile.
    if (!animate) return;
    breath.set(
      withDelay(
        480,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          ),
          2,
        ),
      ),
    );
  }, [animate, progress, breath]);

  const horizontal = Math.abs(from.y - to.y) < 6;
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const d = horizontal
    ? `M${from.x} ${from.y}C${mx} ${from.y + bend} ${mx} ${to.y - bend} ${to.x} ${to.y}`
    : `M${from.x} ${from.y}C${from.x + bend} ${my} ${to.x - bend} ${my} ${to.x} ${to.y}`;
  // Longueur approchée (courbe douce) : suffit pour l'effet de tracé.
  const length = Math.hypot(to.x - from.x, to.y - from.y) * 1.15 + 20;

  const pathProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.get()),
  }));
  const dropProps = useAnimatedProps(() => ({
    r: progress.get() < 1 ? 0 : width * 0.62 + breath.get() * width * 0.22,
  }));

  return (
    <>
      <AnimatedPath
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={[length, length]}
        strokeOpacity={opacity}
        animatedProps={pathProps}
      />
      <AnimatedCircle
        cx={mx}
        cy={my}
        fill={color}
        fillOpacity={opacity}
        animatedProps={dropProps}
      />
    </>
  );
}

import { useEffect } from "react";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Courbure de la bouche : de -1 (triste) à 1 (grand sourire). */
const bend = (level: number) => (level - 3) / 2;

function mouth(b: number) {
  "worklet";
  // Les coins bougent à l'inverse du milieu : la moue et le sourire gardent la même place.
  const corner = 15.4 - b * 1.1;
  return `M 8 ${corner} Q 12 ${corner + b * 4.6} 16 ${corner}`;
}

/** Petit visage (humeur 1 à 5), immobile : pastilles, légendes. */
export function Face({
  level,
  size,
  color,
}: {
  level: number;
  size: number;
  color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={8.6} cy={10} r={1.15} fill={color} />
      <Circle cx={15.4} cy={10} r={1.15} fill={color} />
      <Path
        d={mouth(bend(level))}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Le même visage, dont la bouche glisse d'une humeur à l'autre. */
export function LiveFace({
  level,
  size,
  color,
}: {
  level: number;
  size: number;
  color: string;
}) {
  const b = useSharedValue(bend(level));
  useEffect(() => {
    b.set(withSpring(bend(level), { damping: 9, stiffness: 140 }));
  }, [b, level]);
  const props = useAnimatedProps(() => ({ d: mouth(b.get()) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={8.6} cy={10} r={1.05} fill={color} />
      <Circle cx={15.4} cy={10} r={1.05} fill={color} />
      <AnimatedPath
        animatedProps={props}
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { useToneColor } from "@/home/blob";
import { LiquidTube } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";

import { BADGE_ICONS, badgeTone, type BadgeView } from "./model";

/** Bordure discrète du web (`border-border`) : 6 % du texte. */
const BORDER = "border-fg/6";

/**
 * Jauge liquide (comme le web) : fond de surface, le liquide avance vers la droite et sa
 * surface (bord droit) ondule.
 */
export function LiquidBar({
  ratio,
  size = "md",
  color,
}: {
  ratio: number;
  size?: "sm" | "md";
  color?: string;
}) {
  const { colors } = useTheme();
  const fill = color ?? colors.accent;
  const height = size === "sm" ? 10 : 16;
  const percent = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <View
      className={`w-full overflow-hidden rounded-full border bg-surface ${BORDER}`}
      style={{ height }}
    >
      {percent > 0 ? (
        <Animated.View
          layout={LinearTransition.duration(600)}
          className="h-full flex-row"
          style={{ width: `${percent}%` }}
        >
          <View className="h-full flex-1" style={{ backgroundColor: fill }} />
          <Svg
            width={6}
            height={height}
            viewBox="0 0 12 40"
            preserveAspectRatio="none"
          >
            <Path d="M0 0H6Q12 5 6 10T6 20T6 30T6 40H0Z" fill={fill} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Rond liquide : le niveau monte du bas, une vague à la surface, la valeur au centre. */
export function LiquidCircle({
  ratio,
  size,
  value,
}: {
  ratio: number;
  size: number;
  value: string;
}) {
  const { colors } = useTheme();
  const percent = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <View
      className={`items-center justify-center overflow-hidden rounded-full border bg-surface ${BORDER}`}
      style={{ width: size, height: size }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: `${percent}%`,
          backgroundColor: colors.accent,
        }}
      >
        {percent > 0 && percent < 100 ? (
          <View
            style={{
              position: "absolute",
              left: 0,
              bottom: "100%",
              marginBottom: -1,
            }}
          >
            <Svg
              width={size}
              height={6}
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
            >
              <Path d="M0 6Q25 0 50 6T100 6V12H0Z" fill={colors.accent} />
            </Svg>
          </View>
        ) : null}
      </View>
      <Text
        className={`font-display text-xl ${percent >= 55 ? "text-on-accent" : "text-fg"}`}
      >
        {value}
      </Text>
    </View>
  );
}

const DROP = 176;
const CREST = 14;
/** Hauteur d'une nappe. */
const TIDE = DROP + CREST * 2;

/**
 * Le niveau : une grande goutte qui se remplit d'XP jusqu'au suivant. Le liquide monte à
 * l'arrivée et sa surface ondule ; il reste pâle, le chiffre se lit à toutes les hauteurs.
 */
export function LevelDrop({
  level,
  ratio,
  caption,
  label,
}: {
  level: number;
  /** 0 à 1 : avancée vers le niveau suivant. */
  ratio: number;
  /** « Niveau ». */
  caption: string;
  label: string;
}) {
  const { colors } = useTheme();
  const fill = Math.min(1, Math.max(0, ratio));
  const morph = useSharedValue(0);
  useEffect(() => {
    morph.set(
      withRepeat(
        withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [morph]);
  const back = mix(colors.bg, colors.accent, 0.12);
  const shape = useAnimatedStyle(() => {
    const r = (base: number, phase: number) =>
      DROP * (base + 0.04 * Math.sin((morph.get() + phase) * Math.PI));
    return {
      width: DROP,
      height: DROP,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: back,
      borderTopLeftRadius: r(0.54, 0),
      borderTopRightRadius: r(0.44, 0.5),
      borderBottomRightRadius: r(0.52, 1),
      borderBottomLeftRadius: r(0.46, 1.5),
    };
  });
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fill * 100) }}
      style={{ width: DROP + 36, height: DROP + 8, alignItems: "center" }}
    >
      <Animated.View style={shape}>
        <Tide ratio={fill} duration={5200} opacity={0.45} />
        <Tide ratio={fill} duration={3800} opacity={0.7} reverse />
        <Text className="font-semibold text-sm text-fg">{caption}</Text>
        <Text
          className="font-display text-fg"
          style={{ fontSize: 76, lineHeight: 96, letterSpacing: -2 }}
        >
          {level}
        </Text>
      </Animated.View>
      {/* Deux gouttes qui s'en échappent. */}
      {[
        { right: 4, top: 22, size: 16 },
        { left: 6, top: 138, size: 12 },
      ].map(({ size, ...place }) => (
        <View
          key={size}
          style={{
            position: "absolute",
            ...place,
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: mix(colors.bg, colors.accent, 0.6),
          }}
        />
      ))}
    </View>
  );
}

/** Nappe de liquide : elle défile sans fin et monte jusqu'à `ratio`. */
function Tide({
  ratio,
  duration,
  opacity,
  reverse = false,
}: {
  ratio: number;
  duration: number;
  opacity: number;
  reverse?: boolean;
}) {
  const { colors } = useTheme();
  const id = reverse ? "tide-front" : "tide-back";
  const shift = useSharedValue(0);
  const rise = useSharedValue(0);
  useEffect(() => {
    shift.set(
      withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false),
    );
  }, [shift, duration]);
  useEffect(() => {
    rise.set(withDelay(200, withSpring(ratio, { damping: 16, stiffness: 40 })));
  }, [rise, ratio]);
  // Pâle et opaque : le chiffre passe devant, en clair comme en sombre.
  const top = mix(colors.bg, colors.accent, 0.5);
  const style = useAnimatedStyle(() => ({
    position: "absolute",
    left: 0,
    top: 0,
    width: DROP * 2,
    height: TIDE,
    opacity,
    transform: [
      { translateX: -DROP * (reverse ? 1 - shift.get() : shift.get()) },
      { translateY: DROP - rise.get() * (DROP + CREST) },
    ],
  }));
  return (
    <Animated.View style={style} pointerEvents="none">
      {/* Deux périodes : le raccord ne se voit pas quand la nappe reboucle. */}
      <Svg
        width={DROP * 2}
        height={TIDE}
        viewBox={`0 0 400 ${TIDE}`}
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={mix(colors.bg, colors.accent, 0.75)} />
          </LinearGradient>
        </Defs>
        <Path
          d={`M0 7Q50 -6 100 7T200 7T300 7T400 7V${TIDE}H0Z`}
          fill={`url(#${id})`}
        />
      </Svg>
    </Animated.View>
  );
}

const BEAD = 18;
const GAP = 32;

/** Une perle par pas à faire ; celles qui sont faites se relient. Au-delà de 7 : un tube. */
export function Beads({
  value,
  target,
  color,
  label,
}: {
  value: number;
  target: number;
  color: string;
  label: string;
}) {
  const { colors } = useTheme();
  if (target > 7)
    return (
      <View className="flex-1 flex-row items-center gap-4 py-1.5">
        <View className="flex-1">
          <LiquidTube
            percent={(value / target) * 100}
            color={color}
            label={label}
          />
        </View>
        <Text className="font-semibold text-sm" style={{ color }}>
          {value}/{target}
        </Text>
      </View>
    );
  const line = mix(colors.bg, colors.fg, 0.2);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: target, now: value }}
      style={{ width: (target - 1) * GAP + BEAD, height: BEAD + 4 }}
    >
      {Array.from({ length: target - 1 }, (_, i) => {
        const held = i + 1 < value;
        const height = held ? 8 : 3;
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              left: i * GAP + BEAD / 2,
              top: BEAD / 2 - height / 2,
              width: GAP,
              height,
              backgroundColor: held ? color : line,
            }}
          />
        );
      })}
      {Array.from({ length: target }, (_, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            left: i * GAP,
            top: 0,
            width: BEAD,
            height: BEAD,
            borderTopLeftRadius: BEAD * 0.54,
            borderTopRightRadius: BEAD * 0.44,
            borderBottomRightRadius: BEAD * 0.52,
            borderBottomLeftRadius: BEAD * 0.46,
            borderWidth: i < value ? 0 : 2,
            borderColor: mix(colors.bg, color, 0.5),
            backgroundColor: i < value ? color : colors.bg,
          }}
        />
      ))}
    </View>
  );
}

/**
 * Badge en goutte (comme le web) : à la couleur de son module. Obtenu, la goutte est pleine ;
 * à débloquer, le liquide monte selon la progression.
 */
export function BadgeDrop({
  badge,
  size = 56,
}: {
  badge: Pick<BadgeView, "icon" | "tone" | "earned" | "value" | "target">;
  size?: number;
}) {
  const { colors } = useTheme();
  const color = useToneColor(badgeTone(badge.tone));
  const Icon = BADGE_ICONS[badge.icon];
  const ratio = badge.earned
    ? 1
    : Math.min(1, Math.max(0, badge.value / Math.max(1, badge.target)));
  const drop = Math.round(size * 0.76);
  const over = drop * 0.3;
  return (
    <View
      style={{ width: size, height: size }}
      className="items-center justify-center"
    >
      <View
        style={{
          position: "absolute",
          width: drop,
          height: drop,
          transform: [{ rotate: "45deg" }],
          overflow: "hidden",
          borderWidth: 2,
          borderColor: badge.earned ? "transparent" : `${color}4d`,
          backgroundColor: badge.earned ? color : `${colors.fg}0a`,
          borderTopLeftRadius: drop * 0.12,
          borderTopRightRadius: drop / 2,
          borderBottomRightRadius: drop / 2,
          borderBottomLeftRadius: drop / 2,
        }}
      >
        {/* Liquide qui monte du bas (droit, malgré la rotation de la goutte). */}
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            transform: [{ rotate: "-45deg" }],
          }}
        >
          <View
            style={{
              position: "absolute",
              left: -over,
              right: -over,
              bottom: -over,
              height: ratio * drop * 1.6,
              backgroundColor: badge.earned ? color : `${color}4d`,
            }}
          />
        </View>
      </View>
      <Icon
        size={Math.round(size * 0.43)}
        color={badge.earned ? colors.bg : ratio > 0 ? color : colors.muted}
      />
    </View>
  );
}

import { Text, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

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

import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { MODULE_RING } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { WaveIcon, type IconComponent } from "@/ui/icons";
import { Thread } from "@/ui/threads";

const W = 320;
const H = 316;
const CENTER = { x: 160, y: 158 };
const BODY = 148;
/** Une goutte par module autour de l'entité (centre, taille) : volontairement irrégulier. */
const SPOTS = [
  { x: 164, y: 26, size: 48, bend: 8 },
  { x: 284, y: 88, size: 52, bend: -12 },
  { x: 280, y: 226, size: 46, bend: 10 },
  { x: 170, y: 290, size: 50, bend: -8 },
  { x: 40, y: 236, size: 54, bend: 12 },
  { x: 36, y: 92, size: 46, bend: -10 },
];
const BEAT = 2400;

/**
 * Le second cerveau : l'entité au centre, reliée à ses six modules. Tour à tour, un module lui
 * envoie sa matière par le fil, et son pictogramme apparaît dans l'entité. Décoratif.
 */
export function BrainScene({ scale = 1 }: { scale?: number }) {
  const { colors } = useTheme();
  const [active, setActive] = useState(-1);
  useEffect(() => {
    const timer = setInterval(
      () => setActive((i) => (i + 1) % MODULE_RING.length),
      BEAT,
    );
    return () => clearInterval(timer);
  }, []);

  // L'entité reçoit : elle gonfle un peu, puis se repose.
  const gulp = useSharedValue(0);
  useEffect(() => {
    if (active < 0) return;
    gulp.set(
      withSequence(
        withTiming(0, { duration: 380 }),
        withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 150 }),
      ),
    );
  }, [active, gulp]);
  const body = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + gulp.get() * 0.06 }],
  }));

  const rest = mix(colors.bg, colors.accent, 0.28);
  const current = MODULE_RING[active];
  const spot = SPOTS[active];

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      style={{ width: W * scale, height: H * scale }}
    >
      <View
        style={{
          width: W,
          height: H,
          transformOrigin: "top left",
          transform: [{ scale }],
        }}
      >
        <Svg
          width={W}
          height={H}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          {SPOTS.map((s) => (
            <Thread
              key={s.x}
              from={CENTER}
              to={s}
              color={rest}
              width={6}
              bend={s.bend}
            />
          ))}
          {current && spot ? (
            <Thread
              key={active}
              from={spot}
              to={CENTER}
              color={colors[current.tone]}
              width={7}
              bend={-spot.bend}
            />
          ) : null}
        </Svg>

        {MODULE_RING.map((module, i) => (
          <Drop key={module.key} index={i} active={i === active}>
            <BubbleIcon
              tone={module.tone}
              icon={module.icon}
              size={SPOTS[i].size}
            />
          </Drop>
        ))}

        <View
          style={{
            position: "absolute",
            left: CENTER.x - BODY / 2,
            top: CENTER.y - BODY / 2,
          }}
        >
          <Animated.View style={body}>
            <Entity size={BODY} lively>
              <View style={{ width: GLYPH, height: GLYPH }}>
                <Glyph
                  key={active}
                  icon={current?.icon ?? WaveIcon}
                  delay={active < 0 ? 0 : 420}
                />
              </View>
            </Entity>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const GLYPH = 60;

/** Pictogramme en relief. L'ancien reste jusqu'à l'arrivée du nouveau : jamais vide. */
export function Glyph({
  icon: Icon,
  delay,
  size = GLYPH,
}: {
  icon: IconComponent;
  delay: number;
  size?: number;
}) {
  return (
    <Animated.View
      entering={ZoomIn.delay(delay).duration(320)}
      exiting={FadeOut.delay(delay > 0 ? delay - 40 : 0).duration(160)}
      style={{ position: "absolute" }}
    >
      <View style={{ position: "absolute", left: 2, top: 2 }}>
        <Icon size={size} color="rgba(0,0,0,0.25)" strokeWidth={1.9} />
      </View>
      <Icon size={size} color="rgba(255,255,255,0.95)" strokeWidth={1.9} />
    </Animated.View>
  );
}

function Drop({
  index,
  active,
  children,
}: {
  index: number;
  active: boolean;
  children: React.ReactNode;
}) {
  const { x, y, size } = SPOTS[index];
  const push = useSharedValue(0);
  useEffect(() => {
    if (active)
      push.set(
        withSequence(
          withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 8, stiffness: 160 }),
        ),
      );
  }, [active, push]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + push.get() * 0.18 }],
  }));
  return (
    <View
      style={{ position: "absolute", left: x - size / 2, top: y - size / 2 }}
    >
      <Animated.View entering={ZoomIn.delay(260 + index * 70).duration(380)}>
        <Animated.View style={style}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}

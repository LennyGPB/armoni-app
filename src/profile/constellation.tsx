import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { Glyph } from "@/auth/brain-scene";
import { useTheme } from "@/theme/theme";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { UserIcon, type IconComponent } from "@/ui/icons";
import { Thread } from "@/ui/threads";

const H = 318;
const BODY = 128;
const MIDDLE = 140;
const DROP = 54;
const LABEL = 128;
/** Nom d'une goutte : sa ligne et l'écart avec elle. */
const NAME = 22;
/** Autour de soi : écart au centre (en parts de la largeur), hauteur, courbure du fil. `above` : nom au-dessus, le fil passe dessous. */
const SPOTS = [
  { dx: -0.35, y: 58, bend: 12, above: true },
  { dx: 0.35, y: 50, bend: -12, above: true },
  { dx: -0.35, y: 196, bend: -10 },
  { dx: 0.35, y: 204, bend: 10 },
  { dx: 0, y: 264, bend: 8 },
];

export type Star = { key: string; label: string; icon: IconComponent };

/**
 * Toi, relié à ce qui te définit : une goutte par rubrique. La toucher envoie sa matière au
 * centre, qui prend son pictogramme ; toucher le centre revient à toi.
 */
export function Constellation({
  stars,
  selected,
  homeLabel,
  onSelect,
}: {
  stars: readonly Star[];
  selected: string | null;
  homeLabel: string;
  onSelect: (key: string | null) => void;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const center = { x: width / 2, y: MIDDLE };
  const at = (i: number) => ({
    x: width / 2 + SPOTS[i].dx * width,
    y: SPOTS[i].y,
  });
  const index = stars.findIndex((star) => star.key === selected);

  const gulp = useSharedValue(0);
  useEffect(() => {
    gulp.set(
      withSequence(
        withTiming(0, { duration: index < 0 ? 0 : 300 }),
        withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 160 }),
      ),
    );
  }, [gulp, index]);
  const body = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + gulp.get() * 0.07 }],
  }));

  function select(key: string | null) {
    if (key === selected) return;
    void Haptics.selectionAsync();
    onSelect(key);
  }

  return (
    <View
      style={{ height: H }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <>
          <Svg
            pointerEvents="none"
            width={width}
            height={H}
            style={{ position: "absolute", left: 0, top: 0 }}
          >
            {stars.map((star, i) => (
              <Thread
                key={star.key}
                from={center}
                to={at(i)}
                color={mix(colors.bg, colors.accent, 0.24)}
                width={6}
                bend={SPOTS[i].bend}
              />
            ))}
            {index >= 0 ? (
              <Thread
                key={`on-${selected}`}
                from={at(index)}
                to={center}
                color={colors.accent}
                width={9}
                bend={-SPOTS[index].bend}
              />
            ) : null}
          </Svg>

          {stars.map((star, i) => {
            const on = i === index;
            const { x, y } = at(i);
            return (
              <View
                key={star.key}
                style={{
                  position: "absolute",
                  left: x - LABEL / 2,
                  top: y - DROP / 2 - (SPOTS[i].above ? NAME : 0),
                  width: LABEL,
                }}
              >
                <Animated.View
                  entering={ZoomIn.delay(160 + i * 70).duration(340)}
                >
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={star.label}
                    hitSlop={6}
                    onPress={() => select(on ? null : star.key)}
                    className="items-center active:opacity-70"
                    style={{
                      gap: 4,
                      flexDirection: SPOTS[i].above
                        ? "column-reverse"
                        : "column",
                    }}
                  >
                    <StarDrop icon={star.icon} on={on} />
                    <Text
                      numberOfLines={1}
                      style={{ lineHeight: NAME - 4 }}
                      className={`text-[13px] ${on ? "font-semibold text-accent" : "font-medium text-soft"}`}
                    >
                      {star.label}
                    </Text>
                  </Pressable>
                </Animated.View>
              </View>
            );
          })}

          <View
            style={{
              position: "absolute",
              left: center.x - BODY / 2,
              top: MIDDLE - BODY / 2,
            }}
          >
            <Animated.View style={body}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: index < 0 }}
                accessibilityLabel={homeLabel}
                onPress={() => select(null)}
              >
                <Entity size={BODY} lively>
                  <Glyph
                    key={index}
                    icon={stars[index]?.icon ?? UserIcon}
                    delay={index < 0 ? 0 : 280}
                    size={50}
                  />
                </Entity>
              </Pressable>
            </Animated.View>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Pâle au repos ; choisie, elle prend la matière de l'entité et grossit. */
function StarDrop({ icon: Icon, on }: { icon: IconComponent; on: boolean }) {
  const { colors } = useTheme();
  const grow = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    grow.set(withSpring(on ? 1 : 0, { damping: 9, stiffness: 180 }));
  }, [grow, on]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + grow.get() * 0.14 }],
  }));
  return (
    <Animated.View style={style}>
      {on ? (
        <BubbleIcon tone="entity" icon={Icon} size={DROP} />
      ) : (
        <View
          className="items-center justify-center"
          style={{
            width: DROP,
            height: DROP,
            // Opaque : le fil passe dessous.
            backgroundColor: mix(colors.bg, colors.accent, 0.16),
            borderTopLeftRadius: DROP * 0.52,
            borderTopRightRadius: DROP * 0.46,
            borderBottomRightRadius: DROP * 0.5,
            borderBottomLeftRadius: DROP * 0.42,
          }}
        >
          <Icon size={23} color={colors.accent} strokeWidth={2} />
        </View>
      )}
    </Animated.View>
  );
}

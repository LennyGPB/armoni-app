import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import type { IconComponent } from "@/ui/icons";

/** Hauteur de la bulle, puis taille de la goutte qu'elle devient. */
export const PILL = 52;
const DROP = 44;
const PAD = 18;
/** Icône : petite dans la bulle, grande au centre de l'entité. */
const SMALL = 22;
const ICON = 68;

/**
 * La phrase et son icône dans une bulle. Absorbée : la bulle se resserre en goutte à la couleur
 * du module, monte, se fond dans l'entité, et l'icône grandit en son centre.
 */
export function AbsorbPill({
  text,
  icon: Icon,
  tone,
  absorbed,
  travel,
  maxWidth,
  fontSize = 17,
  enterDelay = 120,
  exitDelay = 0,
  keepIcon = true,
}: {
  text: string;
  icon: IconComponent;
  tone: string;
  absorbed: boolean;
  /** De la bulle au centre de l'entité. */
  travel: { x: number; y: number };
  maxWidth?: number;
  fontSize?: number;
  enterDelay?: number;
  exitDelay?: number;
  /** false : l'icône se dissout elle aussi dans l'entité. */
  keepIcon?: boolean;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const squeeze = useSharedValue(0);
  const rise = useSharedValue(0);
  const { x: dx, y: dy } = travel;
  useEffect(() => {
    if (!absorbed) return;
    squeeze.set(
      withTiming(1, { duration: 340, easing: Easing.inOut(Easing.cubic) }),
    );
    rise.set(
      withDelay(
        260,
        withTiming(1, { duration: 620, easing: Easing.inOut(Easing.cubic) }),
      ),
    );
  }, [absorbed, squeeze, rise]);

  // Calculée ici : le thread UI ne peut pas appeler `mix`.
  const from = mix(colors.bg, colors.fg, 0.14);
  const bubble = useAnimatedStyle(() => {
    const s = squeeze.get();
    const r = rise.get();
    const w = width + (DROP - width) * s;
    const h = PILL + (DROP - PILL) * s;
    return {
      position: "absolute",
      left: (width - w) / 2,
      top: (PILL - h) / 2,
      width: w,
      height: h,
      borderRadius: h / 2,
      backgroundColor: interpolateColor(s, [0, 1], [from, tone]),
      // Elle entre dans l'entité vers la moitié du trajet : elle s'étale et s'y dissout.
      opacity: 1 - Math.min(1, Math.max(0, (r - 0.45) / 0.4)),
      transform: [
        { translateX: dx * r },
        { translateY: dy * r },
        { scaleX: 1 + Math.max(0, r - 0.45) * 2.4 },
        { scaleY: 1 + Math.sin(Math.min(1, r * 2) * Math.PI) * 0.35 },
      ],
    };
  });
  const label = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - squeeze.get() * 2.2),
  }));
  const start = PAD + SMALL / 2 - width / 2;
  const glyph = useAnimatedStyle(() => {
    const small = SMALL / ICON;
    return {
      position: "absolute",
      left: width / 2 - ICON / 2,
      top: PILL / 2 - ICON / 2,
      width: ICON,
      height: ICON,
      opacity: keepIcon
        ? 1
        : 1 - Math.min(1, Math.max(0, (rise.get() - 0.6) / 0.35)),
      transform: [
        { translateX: start * (1 - squeeze.get()) + dx * rise.get() },
        { translateY: dy * rise.get() },
        { scale: small + (1 - small) * rise.get() },
      ],
    };
  });
  const tinted = useAnimatedStyle(() => ({ opacity: 1 - squeeze.get() }));
  const relief = useAnimatedStyle(() => ({ opacity: squeeze.get() }));

  return (
    <Animated.View
      entering={FadeInDown.duration(450).delay(enterDelay)}
      exiting={FadeOutUp.duration(300).delay(exitDelay)}
    >
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{
          height: PILL,
          maxWidth,
          justifyContent: "center",
          paddingLeft: PAD + SMALL + 10,
          paddingRight: PAD + 2,
        }}
      >
        {width > 0 ? <Animated.View style={bubble} /> : null}
        <Animated.View style={label}>
          <Text
            numberOfLines={1}
            className="font-medium text-fg"
            style={{ fontSize }}
          >
            {text}
          </Text>
        </Animated.View>
        {width > 0 ? (
          <Animated.View style={glyph}>
            <Animated.View style={tinted}>
              <Icon size={ICON} color={tone} strokeWidth={2.2} />
            </Animated.View>
            <View style={{ position: "absolute" }}>
              <Animated.View style={relief}>
                {/* Relief : ombre décalée sous le trait nacré. */}
                <View style={{ position: "absolute", left: 2, top: 3 }}>
                  <Icon
                    size={ICON}
                    color="rgba(0,0,0,0.25)"
                    strokeWidth={1.9}
                  />
                </View>
                <Icon
                  size={ICON}
                  color="rgba(255,255,255,0.96)"
                  strokeWidth={1.9}
                />
              </Animated.View>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

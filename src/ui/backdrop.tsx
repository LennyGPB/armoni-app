import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { useTheme } from "@/theme/theme";

/** « #2e7a53 » + 0.18 → « #2e7a532e ». */
const alpha = (hex: string, a: number) =>
  `${hex}${Math.round(a * 255)
    .toString(16)
    .padStart(2, "0")}`;

/**
 * Fond : dégradé vert qui monte du bas de l'écran (valeurs validées : 70 %, 80 % si `tall`),
 * et deux halos doux de la matière de l'entité, centrés sous le bas (comme PageBackdrop, web).
 * Tailles prises sur le calque lui-même (sur Android, la fenêtre est plus courte que l'écran).
 */
export function Backdrop({ tall = false }: { tall?: boolean }) {
  const { colors } = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { w: width, h: height } = size;
  return (
    <View
      pointerEvents="none"
      onLayout={(e) =>
        setSize({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        })
      }
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        overflow: "hidden",
      }}
    >
      {height > 0 ? (
        <LinearGradient
          colors={[
            alpha(colors.accent, 0),
            alpha(colors.accent, 0.12),
            alpha(colors.accent, 0.38),
          ]}
          locations={[0, 0.6, 1]}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: height * (tall ? 0.8 : 0.7),
          }}
        />
      ) : null}
      {tall || height === 0 ? null : (
        // Halos : disques dégradés (pas de flou natif), centres sous le bas du calque.
        <Svg
          width={width}
          height={height}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          <Defs>
            <RadialGradient id="halo-tint" cx="50%" cy="50%" r="50%">
              <Stop
                offset="0"
                stopColor={colors.entityTint}
                stopOpacity={0.18}
              />
              <Stop offset="1" stopColor={colors.entityTint} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="halo-deep" cx="50%" cy="50%" r="50%">
              <Stop
                offset="0"
                stopColor={colors.entityDeep}
                stopOpacity={0.18}
              />
              <Stop offset="1" stopColor={colors.entityDeep} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={64} cy={height + 60} r={230} fill="url(#halo-tint)" />
          <Circle
            cx={width - 16}
            cy={height + 60}
            r={210}
            fill="url(#halo-deep)"
          />
        </Svg>
      )}
    </View>
  );
}

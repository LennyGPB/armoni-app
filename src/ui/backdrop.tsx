import { LinearGradient } from "expo-linear-gradient";
import { useWindowDimensions, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { useTheme } from "@/theme/theme";

/** « #2e7a53 » + 0.18 → « #2e7a532e ». */
const alpha = (hex: string, a: number) =>
  `${hex}${Math.round(a * 255)
    .toString(16)
    .padStart(2, "0")}`;

/** Partie visible des halos (rayon 230, centre 60 sous le bas). */
const HALO = 170;

/**
 * Fond uni partout, sauf dans les pages d'un module (à sa couleur) et à l'ouverture de l'app
 * (`always`) : dégradé qui monte du bas de l'écran (30 %, 40 % si `tall`),
 * et deux halos doux de la matière de l'entité, centrés sous le bas (comme PageBackdrop, web).
 */
export function Backdrop({
  tall = false,
  always = false,
}: {
  tall?: boolean;
  always?: boolean;
}) {
  const { colors, tone } = useTheme();
  const { width } = useWindowDimensions();
  if (!tone && !always) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        overflow: "hidden",
      }}
    >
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
          height: tall ? "40%" : "30%",
        }}
      />
      {tall ? null : (
        // Halos : disques dégradés (pas de flou natif), centres sous le bas du calque. Le dessin
        // ne couvre que ce qui se voit : un SVG plein écran coûte une image entière en mémoire.
        <Svg
          width={width}
          height={HALO}
          style={{ position: "absolute", left: 0, bottom: 0 }}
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
          <Circle cx={64} cy={HALO + 60} r={230} fill="url(#halo-tint)" />
          <Circle
            cx={width - 16}
            cy={HALO + 60}
            r={210}
            fill="url(#halo-deep)"
          />
        </Svg>
      )}
    </View>
  );
}

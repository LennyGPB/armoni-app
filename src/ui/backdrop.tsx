import { LinearGradient } from "expo-linear-gradient";
import { useWindowDimensions } from "react-native";

import { useTheme } from "@/theme/theme";

/** Fond : dégradé vert discret qui monte du bas de l'écran (`tall` : plus haut, accueil de l'onboarding). */
export function Backdrop({ tall = false }: { tall?: boolean }) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const alpha = (a: number) =>
    `${colors.accent}${Math.round(a * 255)
      .toString(16)
      .padStart(2, "0")}`;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[alpha(0), alpha(tall ? 0.07 : 0.06), alpha(tall ? 0.24 : 0.18)]}
      locations={[0, 0.6, 1]}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: height * (tall ? 0.75 : 0.35),
      }}
    />
  );
}

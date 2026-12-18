import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";

/** Épaisseur de l'attache : l'écart entre les deux blocs. */
export const NECK = 26;

/**
 * Attache liquide entre deux blocs : la matière s'étire d'un bord à l'autre, une goutte au
 * milieu. Translucide : le dégradé du fond reste visible partout. Décoratif.
 * `side` : entre deux blocs côte à côte (à hauteur de leur titre).
 */
export function OutlineNeck({ side = false }: { side?: boolean }) {
  const { colors } = useTheme();
  if (side)
    return (
      <View
        pointerEvents="none"
        style={{ width: NECK, height: 112, marginTop: 44 }}
      >
        <View
          style={{
            position: "absolute",
            left: (NECK - 112) / 2,
            top: (112 - NECK) / 2,
            transform: [{ rotate: "90deg" }],
          }}
        >
          <OutlineNeck />
        </View>
      </View>
    );
  return (
    <View
      pointerEvents="none"
      style={{ width: 112, height: NECK, alignSelf: "center" }}
    >
      <Svg
        width={112}
        height={NECK}
        viewBox="0 0 120 32"
        preserveAspectRatio="none"
      >
        <Path
          d="M16 0C44 0 55 7 56.5 16C55 25 44 32 16 32H104C76 32 65 25 63.5 16C65 7 76 0 104 0Z"
          fill={colors.fg}
          fillOpacity={0.12}
        />
      </Svg>
      <View
        style={{
          position: "absolute",
          left: 52,
          top: 9,
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: colors.accent,
        }}
      />
    </View>
  );
}

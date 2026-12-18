import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";

/**
 * Attache liquide entre deux blocs : la matière s'étire d'un bord à l'autre, une goutte au
 * milieu. Translucide : le dégradé du fond reste visible partout. Décoratif.
 */
export function OutlineNeck() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{ width: 112, height: 26, alignSelf: "center" }}
    >
      <Svg
        width={112}
        height={26}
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

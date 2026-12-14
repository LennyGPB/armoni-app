import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useColorScheme, View } from "react-native";

import { PALETTE, type Palette, type Scheme } from "./palette";

type ThemeValue = { scheme: Scheme; colors: Palette };

const ThemeContext = createContext<ThemeValue>({
  scheme: "dark",
  colors: PALETTE.dark,
});

/** Thème clair / sombre selon le système ; expose les couleurs aux classes NativeWind et au JS. */
export function ThemeRoot({ children }: { children: ReactNode }) {
  const scheme: Scheme = useColorScheme() === "light" ? "light" : "dark";
  const value = useMemo(() => ({ scheme, colors: PALETTE[scheme] }), [scheme]);
  return (
    <ThemeContext.Provider value={value}>
      <View
        style={[{ flex: 1, backgroundColor: value.colors.bg }]}
      >
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

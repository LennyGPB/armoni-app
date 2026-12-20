import { vars } from "nativewind";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Appearance, Platform, useColorScheme, View } from "react-native";

import { PREF_KEYS, readPref, writePref } from "@/lib/prefs";

import {
  ACCENT_PALETTE,
  isAccentKey,
  moduleAccent,
  PALETTE,
  type AccentKey,
  type ModuleTone,
  type Palette,
  type Scheme,
} from "./palette";

export type ThemeMode = "system" | "light" | "dark";

type ThemeValue = {
  scheme: Scheme;
  colors: Palette;
  mode: ThemeMode;
  accent: AccentKey;
  /** Dans les pages d'un module : sa couleur. */
  tone?: ModuleTone;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: AccentKey) => void;
};

const ThemeContext = createContext<ThemeValue>({
  scheme: "dark",
  colors: PALETTE.dark,
  mode: "system",
  accent: "green",
  setMode: () => {},
  setAccent: () => {},
});

const isMode = (value: unknown): value is ThemeMode =>
  value === "system" || value === "light" || value === "dark";

/** Le système suit le choix de l'app (« auto » : celui de l'appareil). */
const applyMode = (mode: ThemeMode) => {
  // Absent sur le web (aperçu de développement) : le thème y suit le navigateur.
  if (typeof Appearance.setColorScheme === "function")
    Appearance.setColorScheme(mode === "system" ? "auto" : mode);
};

/** « #2e7a53 » → « 46 122 83 » (format des variables CSS : `rgb(var(--accent) / 0.1)`). */
const triplet = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

const toVars = (colors: Palette) =>
  vars(
    Object.fromEntries(
      Object.entries(colors).map(([name, hex]) => [
        `--${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
        triplet(hex),
      ]),
    ),
  );

/**
 * Thème clair / sombre (système ou choisi) et accent débloqué par niveau, gardés sur l'appareil.
 * Expose les couleurs au JS (`useTheme`) et aux classes NativeWind : les variables CSS sont
 * posées sur la vue racine (`vars`) et priment sur celles de global.css. `Appearance` ne sert
 * qu'aux éléments natifs (clavier, flou), et seulement là où il existe (pas sur le web).
 */
export function ThemeRoot({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const stored = readPref(PREF_KEYS.themeMode);
    return isMode(stored) ? stored : "system";
  });
  const [accent, setAccentState] = useState<AccentKey>(() => {
    const stored = readPref(PREF_KEYS.accent);
    return isAccentKey(stored) ? stored : "green";
  });

  useEffect(() => applyMode(mode), [mode]);

  const system = useSystemScheme();
  const scheme: Scheme =
    mode === "system" ? (system === "light" ? "light" : "dark") : mode;

  const setMode = useCallback((next: ThemeMode) => {
    writePref(PREF_KEYS.themeMode, next);
    setModeState(next);
  }, []);
  const setAccent = useCallback((next: AccentKey) => {
    writePref(PREF_KEYS.accent, next);
    setAccentState(next);
  }, []);

  const value = useMemo(
    () => ({
      scheme,
      colors: { ...PALETTE[scheme], ...ACCENT_PALETTE[accent][scheme] },
      mode,
      accent,
      setMode,
      setAccent,
    }),
    [scheme, accent, mode, setMode, setAccent],
  );
  // Toutes les couleurs en variables, posées dès le premier rendu (sinon NativeWind remonte
  // l'arbre au premier changement) : les classes suivent le choix de l'app, web compris.
  const colorVars = useMemo(() => toVars(value.colors), [value.colors]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={[colorVars, { flex: 1, backgroundColor: value.colors.bg }]}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

/**
 * Pages d'un module : l'accent (fond, boutons, fils, champs, entité) prend sa couleur, pour le
 * JS comme pour les classes. `tone` absent : rien ne change.
 */
export function ModuleTheme({
  tone,
  children,
}: {
  tone: ModuleTone | undefined;
  children: ReactNode;
}) {
  const parent = useContext(ThemeContext);
  const value = useMemo(
    () =>
      tone
        ? {
            ...parent,
            tone,
            colors: { ...parent.colors, ...moduleAccent(parent.colors, tone) },
          }
        : parent,
    [parent, tone],
  );
  const colorVars = useMemo(() => toVars(value.colors), [value.colors]);
  if (!tone) return children;
  return (
    <ThemeContext.Provider value={value}>
      <View style={[colorVars, { flex: 1 }]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

const darkQuery = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

/**
 * Schéma du système. Sur le web, NativeWind (darkMode « class ») force `useColorScheme` à
 * « light » : on lit directement la préférence du navigateur.
 */
function useSystemScheme(): "light" | "dark" | null | undefined {
  const native = useColorScheme();
  // Même valeur qu'au rendu serveur (sinon l'hydratation garde les styles du serveur).
  const [web, setWeb] = useState<"light" | "dark">("light");
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const query = darkQuery();
    if (!query) return;
    const onChange = () => setWeb(query.matches ? "dark" : "light");
    // Le premier rendu web vient du serveur (sans `window`) : on recale après l'hydratation.
    onChange();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return Platform.OS === "web" ? (web as "light" | "dark") : native;
}

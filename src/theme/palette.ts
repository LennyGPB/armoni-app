/**
 * Palette Armoni (reprise de fluid-web) : mêmes teintes en clair et en sombre.
 * Hex ici (dégradés, SVG, icônes) ; les mêmes couleurs en variables CSS dans src/global.css
 * (classes NativeWind avec opacité : `bg-fg/10`). Les deux doivent rester identiques.
 */
export type Scheme = "light" | "dark";

const hex = {
  light: {
    bg: "#ffffff",
    surface: "#f4f4f4",
    fg: "#0a0a0a",
    soft: "#3a3a3a",
    muted: "#6b6b6b",
    accent: "#2e7a53",
    onAccent: "#ffffff",
    danger: "#a8434f",
    read: "#5a4fa8",
    food: "#a35f35",
    trip: "#2e6690",
    sport: "#a8434f",
    routine: "#23707a",
    budget: "#82651e",
    entityPearl: "#e3eee7",
    entityTint: "#9dd3b2",
    entityDeep: "#3f6a5a",
  },
  dark: {
    bg: "#000000",
    surface: "#111111",
    fg: "#f5f5f5",
    soft: "#c9c9c9",
    muted: "#8f8f8f",
    accent: "#8fd4a9",
    onAccent: "#0a0a0a",
    danger: "#de9aa2",
    read: "#b9b1e6",
    food: "#ddaa85",
    trip: "#8fb8dc",
    sport: "#de9aa2",
    routine: "#83c6cf",
    budget: "#d8bd7c",
    entityPearl: "#eef6f1",
    entityTint: "#9dd3b2",
    entityDeep: "#4f7d6c",
  },
} as const;

export type ColorName = keyof (typeof hex)["dark"];
export type Palette = Record<ColorName, string>;

export const PALETTE: Record<Scheme, Palette> = hex;

/** Les modules et leur couleur. */
export type ModuleTone =
  "read" | "food" | "trip" | "sport" | "routine" | "budget";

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
    food: "#ab5520",
    trip: "#2e6690",
    sport: "#a8434f",
    routine: "#23707a",
    budget: "#8c6200",
    mental: "#82468f",
    sleep: "#3a4d9c",
    pets: "#5c6b1e",
    couple: "#ad3b78",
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
    food: "#eba678",
    trip: "#8fb8dc",
    sport: "#de9aa2",
    routine: "#83c6cf",
    budget: "#edc766",
    mental: "#d6a5e3",
    sleep: "#96a9f2",
    pets: "#c2d07a",
    couple: "#f0a0c6",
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
  | "read"
  | "food"
  | "trip"
  | "sport"
  | "routine"
  | "budget"
  | "mental"
  | "sleep"
  | "pets"
  | "couple";

/**
 * Thèmes d'accent débloqués par niveau (miroir de fluid-web : src/lib/progress/themes.ts et
 * `[data-accent=…]` de globals.css). Ils changent l'accent et la matière de l'entité.
 */
export const ACCENT_KEYS = [
  "green",
  "ocean",
  "lavender",
  "sand",
  "rose",
  "moss",
] as const;
export type AccentKey = (typeof ACCENT_KEYS)[number];

type AccentColors = Pick<
  Palette,
  "accent" | "entityPearl" | "entityTint" | "entityDeep"
>;

const accent = (
  [accentLight, accentDark]: [string, string],
  [pearlLight, pearlDark]: [string, string],
  tint: string,
  [deepLight, deepDark]: [string, string],
): Record<Scheme, AccentColors> => ({
  light: {
    accent: accentLight,
    entityPearl: pearlLight,
    entityTint: tint,
    entityDeep: deepLight,
  },
  dark: {
    accent: accentDark,
    entityPearl: pearlDark,
    entityTint: tint,
    entityDeep: deepDark,
  },
});

export const ACCENT_PALETTE: Record<AccentKey, Record<Scheme, AccentColors>> = {
  green: accent(["#2e7a53", "#8fd4a9"], ["#e3eee7", "#eef6f1"], "#9dd3b2", [
    "#3f6a5a",
    "#4f7d6c",
  ]),
  ocean: accent(["#2b6a8c", "#8cc3e0"], ["#e2edf3", "#eef5f9"], "#9cc8de", [
    "#3b6278",
    "#4c7488",
  ]),
  lavender: accent(["#5c5296", "#bdb4e8"], ["#ebe8f4", "#f3f1fa"], "#bcb2e0", [
    "#554c80",
    "#665d92",
  ]),
  sand: accent(["#7d6224", "#dcc189"], ["#f2ede2", "#f8f4ea"], "#dcc79a", [
    "#76653d",
    "#85734a",
  ]),
  rose: accent(["#94485e", "#e3a9b8"], ["#f4e9ec", "#faf1f3"], "#e0b2be", [
    "#7d4c5a",
    "#8e5d6b",
  ]),
  moss: accent(["#4c6b2a", "#b5d38e"], ["#ebf0e3", "#f3f7ec"], "#b8d19a", [
    "#4f6236",
    "#607445",
  ]),
};

export function isAccentKey(value: unknown): value is AccentKey {
  return (
    typeof value === "string" &&
    (ACCENT_KEYS as readonly string[]).includes(value)
  );
}

/** Mélange deux couleurs hex (t = part de `b`). */
export function mix(a: string, b: string, t: number): string {
  const read = (hex: string, i: number) =>
    parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const channel = (i: number) =>
    Math.round(read(a, i) * (1 - t) + read(b, i) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(0)}${channel(1)}${channel(2)}`;
}

/** L'accent et la matière de l'entité passés à la couleur d'un module (ses pages). */
export function moduleAccent(colors: Palette, tone: ModuleTone): AccentColors {
  const base = colors[tone];
  return {
    accent: base,
    entityPearl: mix(base, "#ffffff", 0.75),
    entityTint: base,
    entityDeep: mix(base, "#000000", 0.4),
  };
}

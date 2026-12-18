import { View } from "react-native";

import type { ModuleTone } from "@/theme/palette";
import { useTheme } from "@/theme/theme";

import { Entity } from "./entity";
import type { IconComponent } from "./icons";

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

/**
 * Icône « 3D » : une petite bulle mate de la matière de l'entité, à la couleur du module
 * (ou verte pour `entity`), avec le pictogramme embossé (ombre en creux + trait nacré).
 * Toujours mate, sans halo. Décorative.
 */
export function BubbleIcon({
  tone,
  icon: Icon,
  size = 48,
  lively = false,
}: {
  tone: ModuleTone | "entity";
  icon: IconComponent;
  size?: number;
  lively?: boolean;
}) {
  const { colors } = useTheme();
  const base = tone === "entity" ? colors.entityTint : colors[tone];
  const gradient =
    tone === "entity"
      ? undefined
      : ([
          mix(base, "#ffffff", 0.65),
          base,
          mix(base, "#000000", 0.45),
        ] as const);
  const glyph = Math.round(size * 0.42);
  return (
    <Entity size={size} gradient={gradient} lively={lively}>
      <View>
        <View style={{ position: "absolute", left: 1, top: 1 }}>
          <Icon size={glyph} color="rgba(0,0,0,0.25)" strokeWidth={2} />
        </View>
        <Icon size={glyph} color="rgba(255,255,255,0.92)" strokeWidth={2} />
      </View>
    </Entity>
  );
}

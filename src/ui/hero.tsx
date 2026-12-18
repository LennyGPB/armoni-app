import type { ReactNode } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { ModuleTone } from "@/theme/palette";
import { useTheme } from "@/theme/theme";

import { BubbleIcon, mix } from "./bubble-icon";
import type { IconComponent } from "./icons";

const AURA = 176;

/** Gouttes qui s'échappent de la bulle (position dans l'aura, taille). */
const SPLASH = [
  { x: 158, y: 24, size: 16 },
  { x: 176, y: 56, size: 8 },
  { x: 2, y: 128, size: 12 },
] as const;

/**
 * Écran sans contenu (ou l'IA travaille) : la grande bulle du module dans sa goutte pâle, un
 * titre, une phrase, puis l'action. Posé sur le fond, sans cadre.
 */
export function Hero({
  tone,
  icon,
  title,
  body,
  children,
}: {
  tone: ModuleTone | "entity";
  icon: IconComponent;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  // Deux phrases dans un seul texte : la première en titre, la suite dessous.
  const cut = body ? -1 : title.search(/[.!?] /);
  const head = cut > 0 ? title.slice(0, cut + 1) : title;
  const rest = cut > 0 ? title.slice(cut + 2) : body;
  const color = tone === "entity" ? colors.accent : colors[tone];
  return (
    <Animated.View
      entering={FadeInDown.duration(350)}
      className="items-center gap-7 pb-4 pt-8"
    >
      <View
        style={{
          width: AURA,
          height: AURA,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            position: "absolute",
            width: AURA,
            height: AURA,
            backgroundColor: `${color}1a`,
            borderTopLeftRadius: AURA * 0.56,
            borderTopRightRadius: AURA * 0.42,
            borderBottomRightRadius: AURA * 0.54,
            borderBottomLeftRadius: AURA * 0.45,
          }}
        />
        {SPLASH.map((drop) => (
          <View
            key={drop.x}
            style={{
              position: "absolute",
              left: drop.x,
              top: drop.y,
              width: drop.size,
              height: drop.size,
              borderRadius: drop.size / 2,
              backgroundColor: mix(colors.bg, color, 0.6),
            }}
          />
        ))}
        <BubbleIcon tone={tone} icon={icon} size={116} lively />
      </View>
      <View className="items-center gap-2 px-2">
        <Text
          className="text-center font-display text-[28px] leading-9 tracking-tight text-fg"
          style={{ maxWidth: 320 }}
        >
          {head}
        </Text>
        {rest ? (
          <Text
            className="text-center text-base leading-6 text-soft"
            style={{ maxWidth: 320 }}
          >
            {rest}
          </Text>
        ) : null}
      </View>
      {children}
    </Animated.View>
  );
}

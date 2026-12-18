import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";

/** Distance du haut d'une ligne au centre de sa goutte (milieu de la première ligne de texte). */
const PAD = 10;
const LINE = 24;
const CENTER = PAD + LINE / 2;

export type ThreadItem = {
  key: string;
  content: ReactNode;
  /** Goutte pleine (défaut) ou simple contour (à venir, en pause…). */
  outline?: boolean;
  /** Court texte dans la goutte (ex. numéro d'étape) : toutes les gouttes grandissent. */
  mark?: string;
  aside?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/**
 * Liste posée sur un fil : une goutte par ligne, reliées de haut en bas. Remplace les listes à
 * filets (exercices, étapes, jours, historique…).
 */
export function ThreadList({
  items,
  color,
}: {
  items: ThreadItem[];
  color: string;
}) {
  const { colors } = useTheme();
  const big = items.some((item) => item.mark);
  const size = big ? 30 : 14;
  // Opaque : deux tronçons qui se touchent ne doivent pas s'additionner.
  const line = mix(colors.bg, color, 0.4);
  return (
    <View>
      {items.map((item, i) => {
        const body = (
          <>
            <View style={{ width: size }}>
              {items.length > 1 ? (
                <View
                  style={{
                    position: "absolute",
                    left: size / 2 - 2,
                    width: 4,
                    top: i === 0 ? CENTER : 0,
                    ...(i === items.length - 1
                      ? { height: CENTER }
                      : { bottom: 0 }),
                    backgroundColor: line,
                  }}
                />
              ) : null}
              <View
                style={{
                  position: "absolute",
                  top: CENTER - size / 2,
                  width: size,
                  height: size,
                  alignItems: "center",
                  justifyContent: "center",
                  borderTopLeftRadius: size * 0.54,
                  borderTopRightRadius: size * 0.44,
                  borderBottomRightRadius: size * 0.52,
                  borderBottomLeftRadius: size * 0.46,
                  borderWidth: item.outline ? 2.5 : 0,
                  borderColor: color,
                  backgroundColor: item.outline ? colors.bg : color,
                }}
              >
                {item.mark ? (
                  <Text
                    className="font-display text-sm"
                    style={{ color: item.outline ? color : colors.bg }}
                  >
                    {item.mark}
                  </Text>
                ) : null}
              </View>
            </View>
            <View
              className="min-w-0 flex-1"
              style={{ paddingVertical: PAD, minHeight: LINE + PAD * 2 }}
            >
              {item.content}
            </View>
            {item.aside ? (
              <View style={{ marginTop: CENTER - 18, minHeight: 36 }}>
                <View className="min-h-9 justify-center">{item.aside}</View>
              </View>
            ) : null}
          </>
        );
        return item.onPress ? (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.accessibilityLabel}
            onPress={item.onPress}
            className="flex-row gap-3.5 active:opacity-60"
          >
            {body}
          </Pressable>
        ) : (
          <View key={item.key} className="flex-row gap-3.5">
            {body}
          </View>
        );
      })}
    </View>
  );
}

import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";

import { DropCheck } from "./drop-check";
import { Thread } from "./threads";

const CHECK = 40;
const ROW_PAD = 9;

export type CheckItem = {
  key: string;
  done: boolean;
  /** Libellé d'accessibilité (« Marquer … comme fait »). */
  label: string;
  onToggle: () => void;
  /** Titre simple (barré une fois fait), ou `content` pour une ligne plus riche. */
  title?: string;
  content?: ReactNode;
  /** À droite, hors de la zone qui coche (ex. supprimer). */
  aside?: ReactNode;
};

/**
 * Lignes cochables en chaîne : une goutte à gauche de chacune, et un fil liquide entre les
 * gouttes cochées qui se suivent. La seule liste à cocher de l'app.
 */
export function CheckChain({
  rows,
  color,
}: {
  rows: CheckItem[];
  /** Couleur du module ; par défaut, l'accent. */
  color?: string;
}) {
  const { colors } = useTheme();
  const tone = color ?? colors.accent;
  const [boxes, setBoxes] = useState<Record<string, { y: number; h: number }>>(
    {},
  );
  // Déjà coché à l'arrivée : le fil est là, sans se redessiner.
  const [initial] = useState(
    () => new Set(rows.filter((row) => row.done).map((row) => row.key)),
  );
  const bottom = Math.max(0, ...Object.values(boxes).map((b) => b.y + b.h));
  return (
    <View className="py-1">
      <Svg
        pointerEvents="none"
        width={CHECK}
        height={bottom}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        {rows.slice(1).map((row, i) => {
          const above = rows[i];
          const a = boxes[above.key];
          const b = boxes[row.key];
          if (!a || !b || !above.done || !row.done) return null;
          return (
            <Thread
              key={`${above.key}-${row.key}`}
              from={{ x: CHECK / 2, y: a.y + a.h / 2 }}
              to={{ x: CHECK / 2, y: b.y + b.h / 2 }}
              width={10}
              color={tone}
              animate={!(initial.has(above.key) && initial.has(row.key))}
            />
          );
        })}
      </Svg>
      {rows.map((row, i) => (
        <View
          key={row.key}
          className="flex-row items-center gap-2"
          onLayout={(e) => {
            const { y, height } = e.nativeEvent.layout;
            setBoxes((all) => ({ ...all, [row.key]: { y, h: height } }));
          }}
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: row.done }}
            accessibilityLabel={row.label}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              row.onToggle();
            }}
            style={{ paddingVertical: ROW_PAD }}
            className="flex-1 flex-row items-center gap-3.5"
          >
            <DropCheck
              checked={row.done}
              size={CHECK}
              color={tone}
              phase={i * 0.41}
            />
            {row.content ?? (
              <Text
                numberOfLines={2}
                className={`flex-1 text-base leading-snug ${row.done ? "text-muted line-through" : "text-fg"}`}
              >
                {row.title}
              </Text>
            )}
          </Pressable>
          {row.aside}
        </View>
      ))}
    </View>
  );
}

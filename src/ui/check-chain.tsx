import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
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
 * gouttes cochées qui se suivent. Les lignes cochées descendent sous les autres. La seule liste à cocher de l'app.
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
  const [boxes, setBoxes] = useState<Record<string, Row>>({});
  // Déjà coché à l'arrivée : le fil est là, sans se redessiner.
  const [initial] = useState(
    () => new Set(rows.filter((row) => row.done).map((row) => row.key)),
  );
  // Ce qui reste à faire en haut, le fait en bas (chacun dans son ordre d'origine).
  const placed = rows.map((row, i) => ({ row, phase: i * 0.41 }));
  const sorted = [
    ...placed.filter(({ row }) => !row.done),
    ...placed.filter(({ row }) => row.done),
  ];
  return (
    <View className="py-1">
      {sorted.map(({ row, phase }, i) => {
        const below = sorted[i + 1]?.row;
        return (
          <Animated.View
            key={row.key}
            // Le temps de voir la coche, puis la ligne glisse à sa place.
            layout={LinearTransition.delay(220).duration(380)}
            className="flex-row items-center gap-2"
            onLayout={(e) => {
              const { y, height } = e.nativeEvent.layout;
              setBoxes((all) => ({ ...all, [row.key]: { y, h: height } }));
            }}
          >
            {row.done && below?.done ? (
              <Link
                key={below.key}
                from={boxes[row.key]}
                to={boxes[below.key]}
                color={tone}
                animate={!(initial.has(row.key) && initial.has(below.key))}
              />
            ) : null}
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: row.done }}
              accessibilityLabel={row.label}
              onPress={() => {
                feel(!row.done);
                row.onToggle();
              }}
              style={{ paddingVertical: ROW_PAD }}
              className="flex-1 flex-row items-center gap-3.5"
            >
              <DropCheck
                checked={row.done}
                size={CHECK}
                color={tone}
                phase={phase}
              />
              {row.content ? (
                <View className="min-w-0 flex-1 flex-row items-center gap-3">
                  {row.content}
                </View>
              ) : (
                <Text
                  numberOfLines={2}
                  className={`flex-1 text-base leading-snug ${row.done ? "text-muted line-through" : "text-fg"}`}
                >
                  {row.title}
                </Text>
              )}
            </Pressable>
            {row.aside}
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Cochées coup sur coup, la vibration monte : on sent la série. */
const STEPS = [
  Haptics.ImpactFeedbackStyle.Light,
  Haptics.ImpactFeedbackStyle.Medium,
  Haptics.ImpactFeedbackStyle.Heavy,
];
const combo = { at: 0, step: 0 };
function feel(checking: boolean) {
  const now = Date.now();
  combo.step =
    checking && now - combo.at < 4000 ? Math.min(2, combo.step + 1) : 0;
  combo.at = checking ? now : 0;
  void Haptics.impactAsync(STEPS[combo.step]);
}

type Row = { y: number; h: number };

/** Fil vers la ligne du dessous : posé dans la ligne, il se déplace avec elle. */
function Link({
  from,
  to,
  color,
  animate,
}: {
  from?: Row;
  to?: Row;
  color: string;
  animate: boolean;
}) {
  if (!from || !to || to.y <= from.y) return null;
  const start = from.h / 2;
  const end = to.y - from.y + to.h / 2;
  return (
    <Svg
      pointerEvents="none"
      width={CHECK}
      height={end}
      style={{ position: "absolute", left: 0, top: 0 }}
    >
      <Thread
        from={{ x: CHECK / 2, y: start }}
        to={{ x: CHECK / 2, y: end }}
        width={10}
        color={color}
        animate={animate}
      />
    </Svg>
  );
}

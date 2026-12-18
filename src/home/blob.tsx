import { useState, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import type { ModuleTone } from "@/theme/palette";
import { useTheme } from "@/theme/theme";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { DropCheck } from "@/ui/drop-check";
import { Entity } from "@/ui/entity";
import {
  ArrowRightIcon,
  CheckIcon,
  PlusIcon,
  type IconComponent,
} from "@/ui/icons";
import { OutlineNeck } from "@/ui/neck";
import { Thread } from "@/ui/threads";

export type BlobTone = ModuleTone | "entity";

/** Couleur d'un ton (accent pour l'entité). */
export function useToneColor(tone: BlobTone) {
  const { colors } = useTheme();
  return tone === "entity" ? colors.accent : colors[tone];
}

/** Matière d'une bulle à la couleur du module (undefined : le vert de l'entité). */
function useGradient(tone: BlobTone) {
  const { colors } = useTheme();
  if (tone === "entity") return undefined;
  const base = colors[tone];
  return [
    mix(base, "#ffffff", 0.65),
    base,
    mix(base, "#000000", 0.45),
  ] as const;
}

/** Pictogramme embossé (ombre en creux + trait blanc), comme sur le web. */
export function Embossed({
  icon: Icon,
  size,
}: {
  icon: IconComponent;
  size: number;
}) {
  return (
    <View>
      <View style={{ position: "absolute", left: 1, top: 1 }}>
        <Icon size={size} color="rgba(0,0,0,0.4)" strokeWidth={2.75} />
      </View>
      <Icon size={size} color="#ffffff" strokeWidth={2.75} />
    </View>
  );
}

/** Petit rebond au tap (à déclencher depuis la ligne). */
export function usePop() {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  const pop = () =>
    scale.set(withSequence(withSpring(0.85, { duration: 120 }), withSpring(1)));
  return { style, pop };
}

/**
 * Case à cocher en petit blob (D.A. du web) : un contour organique ; cochée, la matière du
 * module la remplit et une coche embossée apparaît. Décorative : la ligne porte le libellé.
 */
export function BlobCheck({
  tone,
  done,
  popStyle,
}: {
  tone: BlobTone;
  done: boolean;
  popStyle?: ReturnType<typeof usePop>["style"];
}) {
  const color = useToneColor(tone);
  const gradient = useGradient(tone);
  return (
    <View className="size-11 items-center justify-center">
      <Animated.View style={popStyle}>
        {done ? (
          <Entity size={30} gradient={gradient} fixed>
            <Embossed icon={CheckIcon} size={15} />
          </Entity>
        ) : (
          <View
            style={{
              width: 28,
              height: 28,
              borderWidth: 2,
              borderColor: color,
              opacity: 0.55,
              borderTopLeftRadius: 15,
              borderTopRightRadius: 12,
              borderBottomRightRadius: 14,
              borderBottomLeftRadius: 13,
            }}
          />
        )}
      </Animated.View>
    </View>
  );
}

/** Blob d'action : toujours rempli de matière, pictogramme embossé. */
export function BlobAction({
  tone,
  icon,
}: {
  tone: BlobTone;
  icon: IconComponent;
}) {
  const gradient = useGradient(tone);
  return (
    <View className="size-11 items-center justify-center">
      <Entity size={32} gradient={gradient} fixed>
        <Embossed icon={icon} size={14} />
      </Entity>
    </View>
  );
}

/**
 * Bloc de la D.A. (accueil, progression) : pas de fond, une bordure fine, son nom précédé de
 * sa bulle 3D. `aside` : une info courte à droite.
 */
export function HomeBlock({
  tone,
  icon,
  title,
  aside,
  children,
}: {
  tone: BlobTone;
  icon: IconComponent;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const color = useToneColor(tone);
  return (
    <View className="rounded-4xl border border-fg/12 px-5 pb-2 pt-4">
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
          <View style={{ marginVertical: -4 }}>
            <BubbleIcon tone={tone} icon={icon} size={36} />
          </View>
          <Text
            className="shrink font-semibold text-sm"
            style={{ color }}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>
        {aside}
      </View>
      {children}
    </View>
  );
}

const CHECK = 40;
const ROW_PAD = 9;

/**
 * Lignes cochables en chaîne : une goutte à gauche de chacune, et un fil entre les gouttes
 * cochées qui se suivent.
 */
export function CheckChain({
  tone,
  rows,
}: {
  tone: BlobTone;
  rows: {
    key: string;
    done: boolean;
    label: string;
    onToggle: () => void;
    content: ReactNode;
  }[];
}) {
  const color = useToneColor(tone);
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
              color={color}
              animate={!(initial.has(above.key) && initial.has(row.key))}
            />
          );
        })}
      </Svg>
      {rows.map((row, i) => (
        <Pressable
          key={row.key}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: row.done }}
          accessibilityLabel={row.label}
          onLayout={(e) => {
            const { y, height } = e.nativeEvent.layout;
            setBoxes((all) => ({ ...all, [row.key]: { y, h: height } }));
          }}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            row.onToggle();
          }}
          style={{ paddingVertical: ROW_PAD }}
          className="flex-row items-center gap-3.5"
        >
          <DropCheck
            checked={row.done}
            size={CHECK}
            color={color}
            phase={i * 0.41}
          />
          {row.content}
        </Pressable>
      ))}
    </View>
  );
}

/** Intercale un col entre les blocs présents (les absents valent null / false). */
export function LinkedBlocks({ children }: { children: ReactNode[] }) {
  const blocks = children.filter(Boolean);
  return (
    <View>
      {blocks.map((block, i) => (
        <View key={i}>
          {i > 0 ? <OutlineNeck /> : null}
          {block}
        </View>
      ))}
    </View>
  );
}

/**
 * Action principale « ajouter » (comme le web) : grosse pilule d'accent, « + » dans une goutte
 * claire, flèche au bout.
 */
export function AddActionButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { style, pop } = usePop();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        pop();
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      className="h-16 flex-row items-center gap-3 rounded-full bg-accent pl-2.5 pr-6 active:opacity-90"
    >
      <Animated.View style={style}>
        <View
          className="size-11 items-center justify-center"
          style={{
            backgroundColor: `${colors.onAccent}2e`,
            borderTopLeftRadius: 25,
            borderTopRightRadius: 18,
            borderBottomRightRadius: 24,
            borderBottomLeftRadius: 20,
          }}
        >
          <PlusIcon size={20} color={colors.onAccent} strokeWidth={2.2} />
        </View>
      </Animated.View>
      <Text className="flex-1 font-display text-lg tracking-tight text-on-accent">
        {label}
      </Text>
      <ArrowRightIcon size={18} color={colors.onAccent} />
    </Pressable>
  );
}

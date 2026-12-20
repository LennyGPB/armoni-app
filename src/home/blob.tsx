import { useEffect, type ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import type { ModuleTone } from "@/theme/palette";
import { useTheme } from "@/theme/theme";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import {
  ArrowRightIcon,
  CheckIcon,
  PlusIcon,
  type IconComponent,
} from "@/ui/icons";
import { GAP } from "@/ui/gap";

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
    <Icon
      size={size}
      color="#ffffff"
      shadow="rgba(0,0,0,0.4)"
      strokeWidth={2.75}
    />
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
          <Entity size={30} gradient={gradient} fixed still>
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
      <Entity size={32} gradient={gradient} fixed still>
        <Embossed icon={icon} size={14} />
      </Entity>
    </View>
  );
}

/** Bloc terminé : force de sa couleur, et ce que perd son contenu. */
const FILL = 0.24;
const FADE = 0.25;

/**
 * Bloc de la D.A. (accueil, progression) : pas de fond, une bordure fine, son nom précédé de
 * sa bulle 3D. `aside` : une info courte à droite. `complete` : tout y est coché, il se remplit
 * de sa couleur et s'estompe.
 */
export function HomeBlock({
  tone,
  icon,
  title,
  aside,
  complete = false,
  children,
}: {
  tone: BlobTone;
  icon: IconComponent;
  title: string;
  aside?: ReactNode;
  complete?: boolean;
  children: ReactNode;
}) {
  const color = useToneColor(tone);
  const full = useSharedValue(complete ? 1 : 0);
  useEffect(() => {
    // Le temps de voir la dernière coche se remplir.
    full.set(
      complete
        ? withDelay(260, withTiming(1, { duration: 420 }))
        : withTiming(0, { duration: 200 }),
    );
  }, [full, complete]);
  const fill = useAnimatedStyle(() => ({
    position: "absolute",
    inset: 0,
    borderRadius: 31,
    backgroundColor: color,
    opacity: full.get() * FILL,
  }));
  const fade = useAnimatedStyle(() => ({ opacity: 1 - full.get() * FADE }));
  return (
    <View className="rounded-4xl border border-fg/12">
      <Animated.View pointerEvents="none" style={fill} />
      <Animated.View style={fade}>
        <View className="px-5 pb-2 pt-4">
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
      </Animated.View>
    </View>
  );
}

/** Espace les blocs présents (les absents valent null / false). */
export function LinkedBlocks({ children }: { children: ReactNode[] }) {
  const blocks = children.filter(Boolean);
  return (
    <View style={{ gap: GAP }}>
      {blocks.map((block, i) => (
        <View key={i}>{block}</View>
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

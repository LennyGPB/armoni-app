import type { ReactNode } from "react";
import * as Haptics from "expo-haptics";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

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
function Embossed({ icon: Icon, size }: { icon: IconComponent; size: number }) {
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

/**
 * Col liquide au trait entre deux blocs à bordure : le creux prend la couleur du fond pour
 * ouvrir les bordures, une goutte au milieu. Les blocs semblent n'en faire qu'un. Décoratif.
 */
export function OutlineNeck() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        alignSelf: "center",
        width: 112,
        height: 28,
        marginVertical: -2,
        zIndex: 1,
      }}
    >
      <Svg
        width={112}
        height={28}
        viewBox="0 -2 120 36"
        preserveAspectRatio="none"
      >
        <Path
          d="M0-2H120V0C88 0 78 9 74 16C78 23 88 32 120 32V34H0V32C32 32 42 23 46 16C42 9 32 0 0 0Z"
          fill={colors.bg}
        />
        <Path
          d="M0 0C32 0 42 9 46 16C42 23 32 32 0 32M120 0C88 0 78 9 74 16C78 23 88 32 120 32"
          fill="none"
          stroke={colors.fg}
          strokeOpacity={0.15}
          strokeWidth={1.2}
        />
      </Svg>
      <View
        className="absolute size-1.5 rounded-full bg-accent/60"
        style={{ left: 53, top: 11 }}
      />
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

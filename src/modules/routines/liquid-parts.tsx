import * as Haptics from "expo-haptics";
import { Children, Fragment, useEffect, useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { CheckIcon, PlusIcon } from "@/ui/icons";

/**
 * Briques de la D.A. des modules (reprises de fluid-web : LiquidTube, BlobCheck, LinkedBlocks,
 * goutte). Partagées par les écrans de modules ; candidates à rejoindre src/ui.
 */

/** Petite goutte pointe en haut (avant un libellé, légende, historique). */
export function Drop({
  color,
  size = 10,
  outline = false,
}: {
  color: string;
  size?: number;
  outline?: boolean;
}) {
  const r = size / 2;
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: outline ? undefined : color,
        borderWidth: outline ? 2 : 0,
        borderColor: color,
        borderTopLeftRadius: r,
        borderBottomLeftRadius: r,
        borderBottomRightRadius: r,
        transform: [{ rotate: "45deg" }],
      }}
    />
  );
}

/** Petit intitulé en capitales espacées (moments, sections internes). */
export function Eyebrow({ children }: { children: string }) {
  return (
    <Text className="text-xs font-semibold uppercase tracking-[2px] text-muted">
      {children}
    </Text>
  );
}

/** Pastille teintée à la couleur du module (compteur, série). */
export function TonePill({ label, color }: { label: string; color: string }) {
  return (
    <View
      className="rounded-full px-2.5 py-0.5"
      style={{ backgroundColor: `${color}1f` }}
    >
      <Text className="text-xs font-semibold" style={{ color }}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Tube de verre qui se remplit (ressort), avec une goutte en tête. Jamais vide : la goutte
 * reste visible à 0 %.
 */
export function LiquidTube({
  percent,
  color,
  label,
}: {
  percent: number;
  color: string;
  label: string;
}) {
  const { colors } = useTheme();
  const [track, setTrack] = useState(0);
  const level = Math.min(100, Math.max(0, percent));
  const width = useSharedValue(0);

  useEffect(() => {
    if (track <= 0) return;
    width.set(
      withSpring(Math.max(12, (track * level) / 100), {
        damping: 14,
        stiffness: 110,
      }),
    );
  }, [track, level, width]);

  // Styles animés seuls (couleurs et positions comprises) : règle Android de l'app.
  const fill = useAnimatedStyle(() => ({
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: width.get(),
    borderRadius: 999,
    backgroundColor: color,
  }));
  const head = useAnimatedStyle(() => ({
    position: "absolute",
    top: -7,
    left: width.get() + 2 - 18,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 4,
    borderColor: colors.bg,
    backgroundColor: color,
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(level) }}
      className="h-3.5 w-full rounded-full border border-fg/12 bg-surface"
    >
      <View
        className="absolute inset-0.5 overflow-hidden rounded-full"
        onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
      >
        <Animated.View style={fill} />
      </View>
      <Animated.View style={head} pointerEvents="none" />
    </View>
  );
}

/**
 * Case à cocher en petit blob : contour à la couleur du module ; une fois fait, rempli de la
 * couleur avec une coche nacrée (petit rebond). Décorative : le libellé est sur le bouton.
 */
export function BlobCheck({ done, color }: { done: boolean; color: string }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (done) scale.set(withSequence(withSpring(1.15), withSpring(1)));
  }, [done, scale]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return (
    <View className="size-11 items-center justify-center">
      <Animated.View style={style}>
        <View
          style={{
            width: 28,
            height: 28,
            borderTopLeftRadius: 15,
            borderTopRightRadius: 13,
            borderBottomRightRadius: 14,
            borderBottomLeftRadius: 12,
            borderWidth: 2,
            borderColor: done ? color : `${color}80`,
            backgroundColor: done ? color : undefined,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {done ? (
            <CheckIcon size={15} color="#ffffff" strokeWidth={3} />
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}

/** Blob « + » (ajouter une idée) : rempli de la couleur une fois ajouté. */
export function BlobPlus({ done, color }: { done: boolean; color: string }) {
  return (
    <View className="size-11 items-center justify-center">
      <View
        style={{
          width: 32,
          height: 32,
          borderTopLeftRadius: 17,
          borderTopRightRadius: 14,
          borderBottomRightRadius: 16,
          borderBottomLeftRadius: 13,
          backgroundColor: done ? `${color}1f` : color,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {done ? (
          <CheckIcon size={15} color={color} strokeWidth={3} />
        ) : (
          <PlusIcon size={16} color="#ffffff" strokeWidth={2.6} />
        )}
      </View>
    </View>
  );
}

/** Retour haptique léger d'une coche. */
export const tick = () =>
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

/**
 * Col liquide au trait entre deux blocs à bordure : le creux prend la couleur du fond et
 * « ouvre » les bordures, une goutte au milieu. Décoratif.
 */
export function OutlineNeck() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        width: 112,
        height: 24,
        marginVertical: -1,
        alignSelf: "center",
        zIndex: 1,
      }}
    >
      <Svg
        width={112}
        height={24}
        viewBox="0 0 120 32"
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
          strokeWidth={1}
        />
      </Svg>
      <View
        style={{
          position: "absolute",
          left: 53,
          top: 9,
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: colors.accent,
          opacity: 0.6,
        }}
      />
    </View>
  );
}

/** Blocs reliés par un col au trait (les absents valent `null`). */
export function LinkedBlocks({ children }: { children: ReactNode }) {
  const blocks = Children.toArray(children);
  return (
    <View>
      {blocks.map((block, index) => (
        <Fragment key={index}>
          {index > 0 ? <OutlineNeck /> : null}
          {block}
        </Fragment>
      ))}
    </View>
  );
}

/** Chiffre clé : bordure fine, chiffre à la couleur du module. */
export function Stat({
  value,
  label,
  color,
}: {
  value: string;
  label: string;
  color: string;
}) {
  return (
    <View className="flex-1 gap-0.5 rounded-3xl border border-fg/12 px-4 py-3">
      <Text
        className="font-display text-2xl tracking-tight"
        style={{ color }}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text className="text-xs text-muted" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Cadre d'un champ court (page, montant, date) : `BareInput` n'a plus de trait, un petit champ
 * prérempli doit quand même se lire comme un champ.
 */
export function FieldBox({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-2xl border border-fg/12 bg-surface pl-1 pr-2">
      {children}
    </View>
  );
}

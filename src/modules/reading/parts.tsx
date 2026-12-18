import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { BookIcon } from "@/ui/icons";

/**
 * Couverture (2:3) : l'image quand elle existe, sinon une plaque aux couleurs de la Lecture
 * avec le titre. Liseré intérieur discret pour la détacher du fond.
 */
export function BookCover({
  uri,
  width,
  title,
}: {
  uri: string | null;
  width: number;
  title?: string;
}) {
  const { colors } = useTheme();
  const height = Math.round(width * 1.5);
  const radius = width >= 100 ? 14 : 10;
  return (
    <View
      style={{
        width,
        height,
        borderRadius: radius,
        overflow: "hidden",
        backgroundColor: uri ? colors.surface : `${colors.read}59`,
      }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width, height }}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
        />
      ) : title && width >= 60 ? (
        <View className="flex-1 justify-end p-2.5">
          <Text
            className="font-display text-xs leading-4 text-fg"
            numberOfLines={4}
          >
            {title}
          </Text>
        </View>
      ) : (
        <View className="flex-1 items-center justify-center">
          <BookIcon size={Math.round(width / 3)} color={colors.read} />
        </View>
      )}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          borderRadius: radius,
          borderWidth: 1,
          borderColor: `${colors.fg}1a`,
        }}
      />
    </View>
  );
}

const FILL = {
  position: "absolute",
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
} as const;

/**
 * Fond d'ambiance : la couverture très floutée remplit le bloc, voile sombre en dégradé
 * par-dessus (texte blanc lisible). Sans couverture : dégradé aux couleurs de la Lecture.
 * À placer en premier dans un conteneur `overflow: hidden`.
 */
export function AmbientCover({
  uri,
  scrim = [0.15, 0.3, 0.8],
}: {
  uri: string | null;
  scrim?: readonly [number, number, number];
}) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={FILL}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{
            position: "absolute",
            left: -40,
            right: -40,
            top: -40,
            bottom: -40,
          }}
          contentFit="cover"
          blurRadius={40}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <LinearGradient
          colors={[colors.read, `${colors.read}b3`, "rgba(0,0,0,0.8)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={FILL}
        />
      )}
      <LinearGradient
        colors={[
          `rgba(0,0,0,${scrim[0]})`,
          `rgba(0,0,0,${scrim[1]})`,
          `rgba(0,0,0,${scrim[2]})`,
        ]}
        style={FILL}
      />
    </View>
  );
}

/** Verre posé sur une image : fond translucide clair (mêmes valeurs dans les deux thèmes). */
export const MEDIA_GLASS = {
  backgroundColor: "rgba(255,255,255,0.15)",
  borderColor: "rgba(255,255,255,0.2)",
  borderWidth: 1,
} as const;

/** Petite pastille en verre sur une image (catégorie, statut). */
export function MediaPill({
  label,
  dot = false,
}: {
  label: string;
  dot?: boolean;
}) {
  return (
    <View
      className="h-8 flex-row items-center gap-1.5 self-start rounded-full px-3"
      style={MEDIA_GLASS}
    >
      {dot ? <View className="size-1.5 rounded-full bg-white" /> : null}
      <Text className="font-medium text-xs text-white">{label}</Text>
    </View>
  );
}

function Star({
  size,
  color,
  filled,
}: {
  size: number;
  color: string;
  filled: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
        fill={filled ? color : "none"}
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Cinq étoiles ; un second tap sur la même étoile efface la note. */
export function RatingStars({
  rating,
  label,
  onRate,
  disabled,
}: {
  rating: number | null;
  label: (count: number) => string;
  onRate: (rating: number | null) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View className="-ml-1.5 flex-row">
      {[1, 2, 3, 4, 5].map((value) => {
        const active = rating !== null && value <= rating;
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={label(value)}
            accessibilityState={{ selected: rating === value }}
            disabled={disabled}
            hitSlop={4}
            onPress={() => onRate(rating === value ? null : value)}
            className="size-9 items-center justify-center"
          >
            <Star
              size={22}
              filled={active}
              color={active ? colors.read : `${colors.fg}40`}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

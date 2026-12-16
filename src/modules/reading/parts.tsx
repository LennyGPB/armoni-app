import { Image } from "expo-image";
import { Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { BookIcon } from "@/ui/icons";

/** Couverture (2:3) : l'image quand elle existe, sinon une plaque teintée avec un livre. */
export function BookCover({
  uri,
  width,
}: {
  uri: string | null;
  width: number;
}) {
  const { colors } = useTheme();
  const height = Math.round(width * 1.5);
  return (
    <View
      style={{
        width,
        height,
        borderRadius: 10,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: `${colors.read}1f`,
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
      ) : (
        <BookIcon size={Math.round(width / 3)} color={colors.read} />
      )}
    </View>
  );
}

/** Barre de progression fine, couleur du module. */
export function ProgressBar({ percent }: { percent: number }) {
  const { colors } = useTheme();
  return (
    <View className="h-2 overflow-hidden rounded-full bg-fg/8">
      <View
        style={{
          width: `${Math.max(0, Math.min(100, percent))}%`,
          backgroundColor: colors.read,
        }}
        className="h-full rounded-full"
      />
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
              color={active ? colors.read : colors.muted}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

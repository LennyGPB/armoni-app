import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import { usePetsT } from "@/i18n/pets-messages";
import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { CheckIcon, FoodIcon } from "@/ui/icons";

import { fmt } from "../life";
import { useFeed, type Pet } from "./model";

const BOWL = 60;

/** Les repas du jour : une gamelle par repas, reliées ; on la remplit en la touchant. */
export function Meals({ pet }: { pet: Pet }) {
  const t = usePetsT();
  const { colors } = useTheme();
  const feed = useFeed();
  const n = pet.mealsPerDay;
  const names =
    n === 1
      ? t.mealNames.one
      : n === 2
        ? t.mealNames.two
        : n === 3
          ? t.mealNames.three
          : null;
  return (
    <View className="flex-row justify-around pb-1 pt-2">
      {Array.from({ length: n }, (_, slot) => {
        const on = pet.fed.includes(slot);
        const label = names?.[slot] ?? fmt(t.mealNumber, { n: slot + 1 });
        return (
          <View key={slot} className="flex-1 items-center gap-2">
            {/* Le fil vers la gamelle d'après : plein quand les deux sont données. */}
            {slot < n - 1 ? (
              <View
                style={{
                  position: "absolute",
                  top: BOWL / 2 - 3,
                  left: "50%",
                  width: "100%",
                  height: 6,
                  backgroundColor:
                    on && pet.fed.includes(slot + 1)
                      ? colors.pets
                      : mix(colors.bg, colors.pets, 0.24),
                }}
              />
            ) : null}
            <Bowl
              on={on}
              label={label}
              color={colors.pets}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                feed.mutate({ id: pet.id, slot, fed: !on });
              }}
            />
            <Text
              numberOfLines={1}
              className={`text-sm ${on ? "font-medium text-fg" : "text-muted"}`}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Bowl({
  on,
  label,
  color,
  onPress,
}: {
  on: boolean;
  label: string;
  color: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const hop = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: hop.get() }] }));
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      hitSlop={8}
      onPress={() => {
        hop.set(
          withSequence(
            withTiming(0.82, { duration: 90 }),
            withSpring(1, { damping: 6, stiffness: 220 }),
          ),
        );
        onPress();
      }}
    >
      <Animated.View style={style}>
        <View
          style={{
            width: BOWL,
            height: BOWL,
            alignItems: "center",
            justifyContent: "center",
            borderTopLeftRadius: BOWL * 0.54,
            borderTopRightRadius: BOWL * 0.45,
            borderBottomRightRadius: BOWL * 0.52,
            borderBottomLeftRadius: BOWL * 0.46,
            borderWidth: on ? 0 : 2,
            borderColor: mix(colors.bg, color, 0.45),
            backgroundColor: on ? color : colors.bg,
          }}
        >
          {on ? (
            <CheckIcon size={26} color={colors.bg} strokeWidth={2.8} />
          ) : (
            <FoodIcon size={24} color={color} />
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const H = 84;

/** La courbe de poids : un fil, une perle par pesée, la dernière en grand. */
export function WeightLine({
  weights,
  color,
}: {
  weights: Pet["weights"];
  color: string;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const values = weights.map((w) => w.grams);
  const low = Math.min(...values);
  // Une variation de quelques grammes ne doit pas ressembler à une montagne.
  const range = Math.max(Math.max(...values) - low, low * 0.06, 1);
  const x = (i: number) =>
    12 + (i * (width - 24)) / Math.max(1, weights.length - 1);
  const y = (grams: number) => H - 16 - ((grams - low) / range) * (H - 32);
  const path = weights.reduce((d, w, i) => {
    if (i === 0) return `M ${x(0)} ${y(w.grams)}`;
    const middle = (x(i - 1) + x(i)) / 2;
    return `${d} C ${middle} ${y(weights[i - 1].grams)} ${middle} ${y(w.grams)} ${x(i)} ${y(w.grams)}`;
  }, "");
  const show = useSharedValue(0);
  useEffect(() => {
    show.set(withTiming(1, { duration: 500 }));
  }, [show]);
  const style = useAnimatedStyle(() => ({ opacity: show.get() }));
  return (
    <View
      style={{ height: H }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <Animated.View style={style}>
          <Svg width={width} height={H}>
            <Path
              d={path}
              stroke={mix(colors.bg, color, 0.5)}
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
            />
            {weights.map((w, i) => {
              const last = i === weights.length - 1;
              return (
                <Circle
                  key={w.day}
                  cx={x(i)}
                  cy={y(w.grams)}
                  r={last ? 9 : 5}
                  fill={color}
                  stroke={colors.bg}
                  strokeWidth={last ? 3 : 0}
                />
              );
            })}
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

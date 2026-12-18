import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";
import { CheckIcon, PlusIcon, type IconComponent } from "./icons";

const HEIGHT = 44;
const BEAD = 26;
const SIZES: Partial<Record<WeekDay["state"], number>> = {
  rest: 9,
  add: 22,
  picked: 38,
};

export type WeekDay = {
  key: string;
  /** Initiale du jour. */
  letter: string;
  accessibilityLabel: string;
  /**
   * `bridge` : jour sans rien, mais le fil tient quand même (joker). Semaine qui se touche :
   * `picked`, le jour affiché ; `add`, un jour libre où ajouter.
   */
  state: "done" | "next" | "missed" | "rest" | "bridge" | "picked" | "add";
  today?: boolean;
};

const holds = (day: WeekDay) => day.state === "done" || day.state === "bridge";

const wave = (i: number, n: number) =>
  HEIGHT / 2 + 7 * Math.sin((i / (n - 1)) * Math.PI * 2);

/** Une semaine sur un fil qui ondule : une perle par jour, le liquide relie les jours faits. */
export function WeekThread({
  days,
  color,
  icon: Icon,
  onPress,
}: {
  days: WeekDay[];
  color: string;
  /** Dans la goutte du jour `picked`. */
  icon?: IconComponent;
  /** La semaine devient une navigation : on touche un jour. */
  onPress?: (key: string) => void;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const n = days.length;
  const x = (i: number) => ((i + 0.5) * width) / n;
  const path = (from: number, to: number) => {
    let d = "";
    for (let i = from; i <= to + 0.001; i += 0.1)
      d += `${d ? "L" : "M"}${x(i).toFixed(1)} ${wave(i, n).toFixed(1)}`;
    return d;
  };
  return (
    <View
      className="gap-1 pb-2 pt-1"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View style={{ height: HEIGHT }}>
        {width > 0 ? (
          <>
            <Svg width={width} height={HEIGHT} style={{ position: "absolute" }}>
              <Path
                d={path(0, n - 1)}
                fill="none"
                stroke={mix(colors.bg, colors.fg, 0.24)}
                strokeWidth={3}
                strokeLinecap="round"
              />
              {days.map((day, i) =>
                i > 0 && holds(day) && holds(days[i - 1]) ? (
                  <Path
                    key={day.key}
                    d={path(i - 1, i)}
                    fill="none"
                    stroke={color}
                    strokeWidth={10}
                    strokeLinecap="round"
                  />
                ) : null,
              )}
            </Svg>
            {days.map((day, i) => {
              const size = SIZES[day.state] ?? BEAD;
              const picked = day.state === "picked";
              const add = day.state === "add";
              const full = day.state === "done" || picked;
              return (
                <View
                  key={day.key}
                  accessible={!onPress}
                  accessibilityLabel={day.accessibilityLabel}
                  style={{
                    position: "absolute",
                    left: x(i) - size / 2,
                    top: wave(i, n) - size / 2,
                    width: size,
                    height: size,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: size / 2,
                    // Le jour affiché : une goutte, pas un rond parfait.
                    ...(picked
                      ? {
                          borderTopLeftRadius: size * 0.54,
                          borderTopRightRadius: size * 0.44,
                          borderBottomRightRadius: size * 0.52,
                          borderBottomLeftRadius: size * 0.46,
                        }
                      : null),
                    borderWidth:
                      full || day.state === "rest" ? 0 : add ? 1.5 : 2.5,
                    borderColor:
                      day.state === "missed" || add
                        ? mix(colors.bg, colors.fg, 0.28)
                        : color,
                    backgroundColor: full
                      ? color
                      : day.state === "rest"
                        ? mix(colors.bg, colors.fg, 0.28)
                        : colors.bg,
                  }}
                >
                  {picked ? (
                    Icon ? (
                      <Icon size={20} color={colors.bg} strokeWidth={2.2} />
                    ) : null
                  ) : full ? (
                    <CheckIcon size={14} color={colors.bg} strokeWidth={3} />
                  ) : add ? (
                    <PlusIcon size={11} color={colors.muted} strokeWidth={3} />
                  ) : null}
                </View>
              );
            })}
          </>
        ) : null}
      </View>
      <View className="flex-row">
        {days.map((day) => (
          <Text
            key={day.key}
            className="flex-1 text-center font-semibold text-xs uppercase"
            style={{ color: day.today ? color : colors.muted }}
          >
            {day.letter}
          </Text>
        ))}
      </View>
      {onPress ? (
        <View className="absolute inset-0 flex-row">
          {days.map((day) => (
            <Pressable
              key={day.key}
              accessibilityRole="button"
              accessibilityLabel={day.accessibilityLabel}
              accessibilityState={{ selected: day.state === "picked" }}
              onPress={() => onPress(day.key)}
              className="flex-1"
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

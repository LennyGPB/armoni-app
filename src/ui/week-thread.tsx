import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";
import { CheckIcon } from "./icons";

const HEIGHT = 44;
const BEAD = 26;

export type WeekDay = {
  key: string;
  /** Initiale du jour. */
  letter: string;
  accessibilityLabel: string;
  /** `bridge` : jour sans rien, mais le fil tient quand même (joker). */
  state: "done" | "next" | "missed" | "rest" | "bridge";
  today?: boolean;
};

const holds = (day: WeekDay) => day.state === "done" || day.state === "bridge";

const wave = (i: number, n: number) =>
  HEIGHT / 2 + 7 * Math.sin((i / (n - 1)) * Math.PI * 2);

/** Une semaine sur un fil qui ondule : une perle par jour, le liquide relie les jours faits. */
export function WeekThread({
  days,
  color,
}: {
  days: WeekDay[];
  color: string;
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
              const size = day.state === "rest" ? 9 : BEAD;
              const full = day.state === "done";
              return (
                <View
                  key={day.key}
                  accessible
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
                    borderWidth: full || day.state === "rest" ? 0 : 2.5,
                    borderColor:
                      day.state === "missed"
                        ? mix(colors.bg, colors.fg, 0.28)
                        : color,
                    backgroundColor: full
                      ? color
                      : day.state === "rest"
                        ? mix(colors.bg, colors.fg, 0.28)
                        : colors.bg,
                  }}
                >
                  {full ? (
                    <CheckIcon size={14} color={colors.bg} strokeWidth={3} />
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
    </View>
  );
}

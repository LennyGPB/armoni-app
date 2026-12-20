import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { useMentalT } from "@/i18n/mental-messages";
import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";

import { formatDay } from "../life";
import type { MentalDay } from "./model";

const H = 104;
const BASE = 24;

/** L'humeur des deux dernières semaines (la courbe) sur la charge des journées (les barres). */
export function MoodCurve({
  days,
  color,
}: {
  days: MentalDay[];
  color: string;
}) {
  const t = useMentalT();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const slot = width / days.length;
  const x = (i: number) => slot * (i + 0.5);
  const y = (mood: number) => 10 + ((5 - mood) / 4) * (H - 20);
  const heaviest = Math.max(4, ...days.map((d) => d.load));
  const points = days.flatMap((d, i) =>
    d.mood ? [{ x: x(i), y: y(d.mood), day: d.day }] : [],
  );
  // Courbe douce : tangentes horizontales à chaque point.
  const path = points.reduce((d, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const middle = (prev.x + p.x) / 2;
    return `${d} C ${middle} ${prev.y} ${middle} ${p.y} ${p.x} ${p.y}`;
  }, "");
  const bar = mix(colors.bg, colors.fg, 0.1);
  return (
    <View className="gap-3 pb-1">
      <View
        style={{ height: H }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 ? (
          <Svg width={width} height={H}>
            {days.map((d, i) => {
              const height = Math.max(
                d.load > 0 ? 6 : 0,
                (d.load / heaviest) * (H - BASE),
              );
              return height > 0 ? (
                <Rect
                  key={d.day}
                  x={x(i) - slot * 0.34}
                  y={H - height}
                  width={slot * 0.68}
                  height={height}
                  rx={slot * 0.3}
                  fill={bar}
                />
              ) : null;
            })}
            <Path
              d={path}
              stroke={color}
              strokeWidth={4}
              strokeLinecap="round"
              fill="none"
            />
            {points.map((p) => (
              <Circle
                key={p.day}
                cx={p.x}
                cy={p.y}
                r={6}
                fill={color}
                stroke={colors.bg}
                strokeWidth={2.5}
              />
            ))}
          </Svg>
        ) : null}
      </View>
      <View className="flex-row items-center justify-between">
        <Text className="text-xs text-muted">
          {formatDay(days[0].day, { day: "numeric", month: "short" })}
        </Text>
        <View className="flex-row items-center gap-4">
          {(
            [
              [color, t.legendMood],
              [bar, t.legendLoad],
            ] as const
          ).map(([fill, label]) => (
            <View key={label} className="flex-row items-center gap-1.5">
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: fill,
                }}
              />
              <Text className="text-xs text-soft">{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

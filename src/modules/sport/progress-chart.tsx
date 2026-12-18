import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";

import { useSportT } from "@/i18n/sport-messages";
import { useTheme } from "@/theme/theme";

import { fmt, formatDay } from "./model";

type Point = { day: string; value: number };

const H = 96;
const PAD = { top: 12, right: 12, bottom: 18, left: 12 };

/**
 * Petit graphique de progrès (repris de fluid-web) : ligne de 2 px à la couleur du Sport,
 * points, ligne de base discrète ; un tap sur un point affiche sa valeur.
 */
export function ProgressChart({
  title,
  points,
  unit,
}: {
  title: string;
  points: Point[];
  unit: "kg" | "reps" | "s" | "km";
}) {
  const t = useSportT();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const x = (i: number) =>
    PAD.left +
    (i * (width - PAD.left - PAD.right)) / Math.max(1, points.length - 1);
  const y = (v: number) =>
    PAD.top + (1 - (v - min) / span) * (H - PAD.top - PAD.bottom);
  const path = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`,
    )
    .join(" ");
  const label = (v: number) =>
    fmt(t.progress.unit[unit], {
      value: Number.isInteger(v) ? v : v.toFixed(1),
    });
  const date = (day: string) =>
    formatDay(day, { day: "numeric", month: "short" });
  const last = points.length - 1;
  const shown = active ?? last;
  const slot = width / Math.max(1, points.length);

  return (
    <View className="gap-2 rounded-3xl border border-fg/8 p-4">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text
          className="flex-1 text-sm font-semibold text-fg"
          numberOfLines={1}
        >
          {title}
        </Text>
        <Text className="text-sm text-soft">
          {fmt(t.progress.tooltip, {
            date: date(points[shown].day),
            value: label(points[shown].value),
          })}
        </Text>
      </View>
      <View
        accessible
        accessibilityLabel={`${fmt(t.progress.chartLabel, { name: title })} : ${points
          .map((p) => `${date(p.day)} ${label(p.value)}`)
          .join(", ")}`}
        style={{ height: H }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 ? (
          <>
            <Svg width={width} height={H}>
              <Line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={H - PAD.bottom + 4}
                y2={H - PAD.bottom + 4}
                stroke={colors.fg}
                strokeOpacity={0.1}
                strokeWidth={1}
              />
              <Path
                d={path}
                fill="none"
                stroke={colors.sport}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {points.map((p, i) => (
                <Circle
                  key={`${p.day}-${i}`}
                  cx={x(i)}
                  cy={y(p.value)}
                  r={i === shown ? 5 : 4}
                  fill={colors.sport}
                  stroke={colors.bg}
                  strokeWidth={2}
                />
              ))}
            </Svg>
            {/* Zones de tap, plus larges que les points. */}
            <View
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
              }}
              className="flex-row"
            >
              {points.map((p, i) => (
                <Pressable
                  key={`${p.day}-${i}-hit`}
                  style={{ width: slot, height: H }}
                  onPress={() => setActive(i === active ? null : i)}
                />
              ))}
            </View>
            <Text
              className="absolute bottom-0 left-3 text-[10px] text-muted"
              numberOfLines={1}
            >
              {date(points[0].day)}
            </Text>
            <Text
              className="absolute bottom-0 right-3 text-[10px] text-muted"
              numberOfLines={1}
            >
              {date(points[last].day)}
            </Text>
          </>
        ) : null}
      </View>
    </View>
  );
}

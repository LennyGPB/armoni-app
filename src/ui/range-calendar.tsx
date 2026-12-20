import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";
import { ChevronDownIcon } from "./icons";

const ROW = 46;
const DROP = 40;
/** Le liquide entre le départ et le retour : un peu plus fin que les deux gouttes. */
const BAND = 30;

export type DayRange = { start: string | null; end: string | null };

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;
const utc = (y: number, m: number, d: number) =>
  new Date(Date.UTC(y, m, d, 12));
const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(deviceLocale, {
    ...options,
    timeZone: "UTC",
  }).format(date);

/**
 * Un départ et un retour sur un mois : deux gouttes reliées par le liquide. Premier appui = départ,
 * deuxième = retour (avant le départ : il devient le départ), troisième = on recommence.
 */
export function RangeCalendar({
  value,
  onChange,
  today,
  labels,
  single = false,
}: {
  value: DayRange;
  onChange: (value: DayRange) => void;
  /** Jour local (AAAA-MM-JJ). */
  today: string;
  labels: { previous: string; next: string };
  /** Un seul jour (rendez-vous, sortie) : `start`. */
  single?: boolean;
}) {
  const { colors } = useTheme();
  const { start, end } = value;
  const [month, setMonth] = useState(() => {
    const [y, m] = (start ?? today).split("-").map(Number);
    return { y, m: m - 1 };
  });
  const move = (by: number) =>
    setMonth(({ y, m }) => {
      const next = utc(y, m + by, 1);
      return { y: next.getUTCFullYear(), m: next.getUTCMonth() };
    });

  const count = utc(month.y, month.m + 1, 0).getUTCDate();
  // Semaine qui commence le lundi.
  const offset = (utc(month.y, month.m, 1).getUTCDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = i - offset + 1;
    return d >= 1 && d <= count ? d : null;
  });
  const weeks = [0, 1, 2, 3, 4, 5]
    .map((w) => cells.slice(w * 7, w * 7 + 7))
    .filter((week) => week.some(Boolean));
  const band = mix(colors.bg, colors.accent, 0.26);

  const pick = (key: string) => {
    void Haptics.selectionAsync();
    if (single || !start || end || key < start)
      onChange({ start: key, end: null });
    else onChange({ start, end: key });
  };

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <MonthButton
          label={labels.previous}
          turn="90deg"
          onPress={() => move(-1)}
        />
        <Text
          accessibilityLiveRegion="polite"
          className="font-display text-lg tracking-tight text-fg"
        >
          {format(utc(month.y, month.m, 1), { month: "long", year: "numeric" })}
        </Text>
        <MonthButton
          label={labels.next}
          turn="-90deg"
          onPress={() => move(1)}
        />
      </View>
      <View className="flex-row">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Text
            key={i}
            className="flex-1 text-center font-semibold text-xs uppercase text-muted"
          >
            {/* Le 1er janvier 2024 est un lundi. */}
            {format(utc(2024, 0, 1 + i), { weekday: "short" }).slice(0, 1)}
          </Text>
        ))}
      </View>
      <View>
        {weeks.map((week, w) => (
          <View key={w} className="flex-row" style={{ height: ROW }}>
            {week.map((d, i) => {
              if (!d) return <View key={i} className="flex-1" />;
              const key = dayKey(month.y, month.m, d);
              const edge = key === start || key === end;
              const inside =
                start !== null && end !== null && key >= start && key <= end;
              const left = inside && key !== start;
              const right = inside && key !== end;
              // Bouts de ligne arrondis : la bande reprend à la semaine suivante.
              const opens = i === 0 || d === 1 ? BAND / 2 : 0;
              const closes = i === 6 || d === count ? BAND / 2 : 0;
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={format(utc(month.y, month.m, d), {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                  accessibilityState={{ selected: edge || inside }}
                  onPress={() => pick(key)}
                  className="flex-1 items-center justify-center"
                >
                  {left || right ? (
                    <View
                      style={{
                        position: "absolute",
                        top: (ROW - BAND) / 2,
                        height: BAND,
                        left: left ? 0 : "50%",
                        right: right ? 0 : "50%",
                        backgroundColor: band,
                        borderTopLeftRadius: opens,
                        borderBottomLeftRadius: opens,
                        borderTopRightRadius: closes,
                        borderBottomRightRadius: closes,
                      }}
                    />
                  ) : null}
                  {edge ? (
                    <View
                      style={{
                        position: "absolute",
                        width: DROP,
                        height: DROP,
                        backgroundColor: colors.accent,
                        borderTopLeftRadius: DROP * 0.54,
                        borderTopRightRadius: DROP * 0.44,
                        borderBottomRightRadius: DROP * 0.52,
                        borderBottomLeftRadius: DROP * 0.46,
                      }}
                    />
                  ) : null}
                  <Text
                    className="font-medium text-base"
                    style={{
                      color: edge
                        ? colors.onAccent
                        : key === today
                          ? colors.accent
                          : key < today && !inside
                            ? colors.muted
                            : colors.fg,
                    }}
                  >
                    {d}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

function MonthButton({
  label,
  turn,
  onPress,
}: {
  label: string;
  turn: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      className="size-11 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
    >
      <View style={{ transform: [{ rotate: turn }] }}>
        <ChevronDownIcon size={18} color={colors.fg} />
      </View>
    </Pressable>
  );
}

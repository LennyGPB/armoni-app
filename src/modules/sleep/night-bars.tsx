import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";

import { useSleepT } from "@/i18n/sleep-messages";
import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { PlusIcon } from "@/ui/icons";

import { fmt, formatDay, formatMinutes } from "../life";
import type { Night } from "./model";

const H = 148;
const TUBE = 24;

/** Minutes depuis 18 h : une nuit ne coupe jamais l'échelle. */
const sinceEvening = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return (h * 60 + m - 18 * 60 + 1440) % 1440;
};

/** Couchers et levers connus ; une durée seule se place à partir de minuit. */
function span(night: Night) {
  if (night.bedTime && night.wakeTime) {
    const from = sinceEvening(night.bedTime);
    const to = sinceEvening(night.wakeTime);
    return to > from ? { from, to } : null;
  }
  return night.durationMin ? { from: 360, to: 360 + night.durationMin } : null;
}

/**
 * Une semaine de nuits : un tube par nuit, posé entre le coucher (en haut) et le lever (en bas).
 * Plus il est plein de couleur, mieux on a dormi. Toucher un jour ouvre sa nuit.
 */
export function NightBars({
  days,
  nights,
  onPick,
  color,
}: {
  days: string[];
  nights: Night[];
  onPick: (day: string) => void;
  color: string;
}) {
  const t = useSleepT();
  const { colors } = useTheme();
  const byDay = new Map(nights.map((n) => [n.day, n]));
  const spans = days.flatMap((day) => {
    const night = byDay.get(day);
    return (night && span(night)) ?? [];
  });
  const first = Math.min(300, ...spans.map((s) => s.from)) - 20;
  const last = Math.max(780, ...spans.map((s) => s.to)) + 20;
  const y = (minute: number) => ((minute - first) / (last - first)) * H;
  const tone = { 1: 0.38, 2: 0.66, 3: 1 } as const;
  const hour = (minute: number) =>
    `${String((Math.round(minute / 60) + 18) % 24).padStart(2, "0")}:00`;

  return (
    <View className="gap-2">
      <View className="flex-row">
        {/* Repères : minuit et 7 h. */}
        {[360, 780].map((mark) => (
          <View
            key={mark}
            className="absolute inset-x-0 flex-row items-center gap-2"
            style={{ top: y(mark) - 8, height: 16 }}
          >
            <Text className="w-9 text-[11px] text-muted">{hour(mark)}</Text>
            <View className="h-px flex-1 bg-fg/8" />
          </View>
        ))}
        <View className="flex-1 flex-row" style={{ marginLeft: 40 }}>
          {days.map((day, i) => {
            const night = byDay.get(day);
            const at = night ? span(night) : null;
            const name = formatDay(day, { weekday: "long", day: "numeric" });
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={
                  night?.durationMin
                    ? fmt(t.nightLabel, {
                        day: name,
                        time: formatMinutes(night.durationMin),
                      })
                    : fmt(t.nightNone, { day: name })
                }
                onPress={() => onPick(day)}
                className="flex-1 items-center active:opacity-60"
              >
                <View style={{ height: H, width: TUBE }}>
                  {at ? (
                    <Tube
                      key={`${at.from}-${at.to}`}
                      top={y(at.from)}
                      height={y(at.to) - y(at.from)}
                      color={mix(colors.bg, color, tone[night?.quality ?? 2])}
                      index={i}
                    />
                  ) : (
                    <View
                      className="items-center justify-center rounded-full border border-fg/15 bg-bg"
                      style={{ marginTop: H / 2 - 12, width: 24, height: 24 }}
                    >
                      <PlusIcon
                        size={11}
                        color={colors.muted}
                        strokeWidth={3}
                      />
                    </View>
                  )}
                </View>
                <Text
                  className="pt-2 font-semibold text-xs uppercase"
                  style={{
                    color: i === days.length - 1 ? color : colors.muted,
                  }}
                >
                  {formatDay(day, { weekday: "short" }).slice(0, 1)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** Le tube descend de son coucher, l'un après l'autre. */
function Tube({
  top,
  height,
  color,
  index,
}: {
  top: number;
  height: number;
  color: string;
  index: number;
}) {
  const grow = useSharedValue(0.1);
  useEffect(() => {
    grow.set(
      withDelay(index * 55, withSpring(1, { damping: 13, stiffness: 130 })),
    );
  }, [grow, index]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: grow.get() }],
    transformOrigin: "top",
  }));
  return (
    <View style={{ position: "absolute", top, height }}>
      <Animated.View style={style}>
        <View
          style={{
            width: TUBE,
            height,
            backgroundColor: color,
            borderTopLeftRadius: TUBE * 0.54,
            borderTopRightRadius: TUBE * 0.44,
            borderBottomRightRadius: TUBE * 0.52,
            borderBottomLeftRadius: TUBE * 0.46,
          }}
        />
      </Animated.View>
    </View>
  );
}

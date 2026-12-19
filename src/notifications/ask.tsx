import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useNotificationsT } from "@/i18n/notifications-messages";
import { BubbleIcon } from "@/ui/bubble-icon";
import { ChipGroup } from "@/ui/chips";
import { SunIcon } from "@/ui/icons";

import { dayLine } from "./plan";

const TIMES = ["06:30", "07:00", "07:30", "08:00", "08:30", "09:00", "10:00"];

/** Heures par défaut selon le rythme (miroir de armoni-api/src/profile/options.ts). */
export function defaultTimes(chronotype: string | null) {
  if (chronotype === "early")
    return { briefTime: "07:00", checkinTime: "22:00" };
  if (chronotype === "late")
    return { briefTime: "09:00", checkinTime: "23:30" };
  return { briefTime: "08:00", checkinTime: "22:30" };
}

/** Fin de l'onboarding : la notification du matin, telle qu'elle arrivera, et son heure. */
export function AskReminders({
  habits,
  time,
  onTimeChange,
}: {
  habits: number;
  time: string;
  onTimeChange: (time: string) => void;
}) {
  const t = useNotificationsT();
  const body =
    dayLine(
      { habits, tasks: 0, workout: null, dinner: null },
      t,
      deviceLocale,
    ) || t.free;
  return (
    <View className="gap-10">
      <Text
        accessibilityRole="header"
        className="font-display text-[40px] leading-[51px] tracking-tight text-fg"
      >
        {t.ask.title}
      </Text>
      <Animated.View
        entering={FadeInDown.delay(250).duration(450)}
        className="flex-row items-center gap-4 rounded-4xl border border-fg/12 bg-surface p-5"
      >
        <BubbleIcon tone="entity" icon={SunIcon} size={56} />
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="font-semibold text-base text-fg">{t.morning}</Text>
            <Text
              className="text-sm text-muted"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {time}
            </Text>
          </View>
          <Text className="text-base text-soft">{body}</Text>
        </View>
      </Animated.View>
      <ChipGroup
        label={t.ask.hint}
        options={TIMES.map((value) => ({ value, label: value }))}
        value={[time]}
        onChange={([next]) => {
          if (next) onTimeChange(next);
        }}
      />
    </View>
  );
}

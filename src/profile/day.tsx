import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useProfileT } from "@/i18n/profile-messages";
import { useProfileOwnT } from "@/i18n/profile-own-messages";
import { rpcOk } from "@/lib/rpc";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import {
  MinusIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  TimerIcon,
  type IconComponent,
} from "@/ui/icons";

import { ProfileBlock } from "./block";
import { shiftTime, useProfileMutation } from "./model";

type Times = { briefTime: string; checkinTime: string };

const ARC = { height: 92, drop: 40, pad: 20 };
/** La journée dessinée va de 4 h à 4 h : le soir tard reste à droite. */
const DAY_START = 4 * 60;

function dayPart(time: string) {
  const [h, m] = time.split(":").map(Number);
  return ((h * 60 + m - DAY_START + 1440) % 1440) / 1440;
}

/**
 * La journée : le soleil (brief) et la lune (check-in) se déplacent sur l'arc avec leur heure.
 * Réglage par pas de 15 min, enregistré peu après le dernier changement (ou en quittant).
 */
export function DayBlock({ initial }: { initial: Times }) {
  const t = useProfileT().times;
  const own = useProfileOwnT();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [times, setTimes] = useState(initial);
  const save = useProfileMutation((next: Times) =>
    rpcOk("profile", "updateDailyTimes", next),
  );
  const { mutate } = save;
  const unsaved = useRef<Times | null>(null);

  useEffect(() => {
    if (!unsaved.current) return;
    const timer = setTimeout(() => {
      unsaved.current = null;
      mutate(times);
    }, 700);
    return () => clearTimeout(timer);
  }, [times, mutate]);
  useEffect(
    () => () => {
      if (unsaved.current) mutate(unsaved.current);
    },
    [mutate],
  );

  function shift(key: keyof Times, minutes: number) {
    void Haptics.selectionAsync();
    const next = { ...times, [key]: shiftTime(times[key], minutes) };
    unsaved.current = next;
    setTimes(next);
  }

  const span = width - ARC.pad * 2;
  return (
    <ProfileBlock title={own.day} icon={TimerIcon}>
      <View
        style={{ height: ARC.height }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 ? (
          <>
            <Svg
              width={width}
              height={ARC.height}
              style={{ position: "absolute" }}
            >
              <Path
                d={`M ${ARC.pad} ${ARC.height - 14} Q ${width / 2} ${-ARC.height + 50} ${width - ARC.pad} ${ARC.height - 14}`}
                stroke={colors.accent}
                strokeOpacity={0.28}
                strokeWidth={5}
                strokeLinecap="round"
                fill="none"
              />
            </Svg>
            <OnArc part={dayPart(times.briefTime)} span={span} icon={SunIcon} />
            <OnArc
              part={dayPart(times.checkinTime)}
              span={span}
              icon={MoonIcon}
            />
          </>
        ) : null}
      </View>
      <View className="flex-row gap-3">
        <Stepper
          label={t.brief}
          value={times.briefTime}
          onShift={(m) => shift("briefTime", m)}
        />
        <Stepper
          label={t.checkin}
          value={times.checkinTime}
          onShift={(m) => shift("checkinTime", m)}
        />
      </View>
      {save.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
    </ProfileBlock>
  );
}

function OnArc({
  part,
  span,
  icon,
}: {
  part: number;
  span: number;
  icon: IconComponent;
}) {
  const at = useSharedValue(part);
  useEffect(() => {
    at.set(withSpring(part, { damping: 14, stiffness: 160 }));
  }, [part, at]);
  const style = useAnimatedStyle(() => {
    const p = at.get();
    // Même courbe que le tracé (Bézier quadratique), x linéaire.
    const base = ARC.height - 14;
    const top = -ARC.height + 50;
    const y = (1 - p) * (1 - p) * base + 2 * p * (1 - p) * top + p * p * base;
    return {
      transform: [
        { translateX: ARC.pad + span * p - ARC.drop / 2 },
        { translateY: y - ARC.drop / 2 },
      ],
    };
  });
  return (
    <View style={{ position: "absolute", left: 0, top: 0 }}>
      <Animated.View style={style}>
        <BubbleIcon tone="entity" icon={icon} size={ARC.drop} />
      </Animated.View>
    </View>
  );
}

function Stepper({
  label,
  value,
  onShift,
}: {
  label: string;
  value: string;
  onShift: (minutes: number) => void;
}) {
  const { colors } = useTheme();
  const step = (minutes: number, Icon: IconComponent) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${minutes > 0 ? "+" : ""}${minutes} min`}
      hitSlop={6}
      onPress={() => onShift(minutes)}
      className="size-10 items-center justify-center rounded-full bg-accent/10 active:opacity-60"
    >
      <Icon size={17} color={colors.accent} strokeWidth={2.4} />
    </Pressable>
  );
  return (
    <View className="flex-1 items-center gap-2">
      <Text numberOfLines={1} className="text-xs text-muted">
        {label}
      </Text>
      <View className="w-full flex-row items-center justify-between">
        {step(-15, MinusIcon)}
        <Text
          accessibilityLabel={`${label} ${value}`}
          className="font-display text-xl leading-7 text-fg"
        >
          {value}
        </Text>
        {step(15, PlusIcon)}
      </View>
    </View>
  );
}

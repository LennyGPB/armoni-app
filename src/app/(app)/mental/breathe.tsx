import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useMentalT } from "@/i18n/mental-messages";
import { fmt } from "@/modules/life";
import { useLogBreath } from "@/modules/mental/model";
import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { CheckIcon, WindIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { MotionView } from "@/ui/motion";
import { Page } from "@/ui/page";

type Step = { key: "in" | "hold" | "out" | "rest"; seconds: number };
/** Un cycle, et combien de fois : environ deux minutes. */
const TECHNIQUES = {
  calm: {
    cycles: 12,
    steps: [
      { key: "in", seconds: 5 },
      { key: "out", seconds: 5 },
    ],
  },
  focus: {
    cycles: 8,
    steps: [
      { key: "in", seconds: 4 },
      { key: "hold", seconds: 4 },
      { key: "out", seconds: 4 },
      { key: "rest", seconds: 4 },
    ],
  },
  night: {
    cycles: 6,
    steps: [
      { key: "in", seconds: 4 },
      { key: "hold", seconds: 7 },
      { key: "out", seconds: 8 },
    ],
  },
} as const satisfies Record<string, { cycles: number; steps: readonly Step[] }>;
type Technique = keyof typeof TECHNIQUES;
const NAMES = Object.keys(TECHNIQUES) as Technique[];

const BODY = 132;
/** Poumons vides, poumons pleins. */
const EMPTY = 0.82;
const FULL = 1.5;
/** Quittée en route : elle compte à partir d'une minute. */
const COUNTS = 60;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Respiration guidée : la bulle se gonfle et se vide, une perle s'allume à chaque cycle. */
export default function BreatheScreen() {
  const t = useMentalT();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const tone = colors.mental;
  const ring = Math.min(width - 40, 340);
  const [technique, setTechnique] = useState<Technique>("calm");
  const [state, setState] = useState<"ready" | "running" | "done">("ready");
  const [beat, setBeat] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const log = useLogBreath();

  const { cycles, steps } = TECHNIQUES[technique];
  const total = cycles * steps.reduce((sum, s) => sum + s.seconds, 0);
  const step: Step = steps[beat % steps.length];
  const done = Math.floor(beat / steps.length);

  const air = useSharedValue(1);
  const last = cycles * steps.length;
  const { mutate } = log;

  // Un temps : la bulle va au bon volume pendant toute sa durée, puis on passe au suivant.
  useEffect(() => {
    if (state !== "running") return;
    void Haptics.impactAsync(
      step.key === "in"
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light,
    );
    if (step.key === "in" || step.key === "out")
      air.set(
        withTiming(step.key === "in" ? FULL : EMPTY, {
          duration: step.seconds * 1000,
          easing: Easing.inOut(Easing.sin),
        }),
      );
    const timer = setTimeout(() => {
      if (beat + 1 < last) return setBeat(beat + 1);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setState("done");
      air.set(withSpring(1.1, { damping: 8, stiffness: 90 }));
      mutate(total);
    }, step.seconds * 1000);
    return () => clearTimeout(timer);
  }, [state, beat, last, step.key, step.seconds, air, mutate, total]);

  useEffect(() => {
    if (state !== "running") return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [state]);

  // Écran quitté en route.
  const left = useRef(0);
  useEffect(() => {
    left.current = state === "running" ? elapsed : 0;
  }, [state, elapsed]);
  useEffect(
    () => () => {
      if (left.current >= COUNTS) mutate(left.current);
    },
    [mutate],
  );

  const body = useAnimatedStyle(() => ({
    transform: [{ scale: air.get() }],
  }));

  const stop = () => {
    if (elapsed >= COUNTS) mutate(elapsed);
    left.current = 0;
    setState("ready");
    setBeat(0);
    setElapsed(0);
    air.set(withTiming(1, { duration: 500 }));
  };

  const beads = state === "ready" ? 0 : state === "done" ? cycles : done;
  return (
    <Page
      title={t.breath.title}
      backLabel={t.back}
      footer={
        state === "done" ? (
          <LiquidButton
            label={t.breath.finish}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          />
        ) : state === "running" ? (
          <LiquidButton quiet label={t.breath.stop} onPress={stop} />
        ) : (
          <LiquidButton
            label={t.breath.start}
            onPress={() => setState("running")}
          />
        )
      }
    >
      <View
        className="items-center justify-center self-center"
        style={{ width: ring, height: ring }}
      >
        <Aura air={air} color={mix(colors.bg, tone, 0.1)} lag={1.34} />
        <Aura air={air} color={mix(colors.bg, tone, 0.2)} lag={1.16} />
        {Array.from({ length: cycles }, (_, i) => {
          const angle = (i / cycles) * Math.PI * 2 - Math.PI / 2;
          return (
            <Bead
              key={`${technique}-${i}`}
              x={ring / 2 + Math.cos(angle) * (ring / 2 - 9)}
              y={ring / 2 + Math.sin(angle) * (ring / 2 - 9)}
              on={i < beads}
              color={tone}
            />
          );
        })}
        <MotionView style={[{ width: BODY, height: BODY }, body]}>
          <Entity size={BODY} lively>
            {state === "done" ? (
              <CheckIcon
                size={54}
                color="rgba(255,255,255,0.94)"
                strokeWidth={2}
              />
            ) : (
              <WindIcon size={54} color="rgba(255,255,255,0.94)" />
            )}
          </Entity>
        </MotionView>
      </View>

      <View className="items-center gap-2" style={{ minHeight: 92 }}>
        <Animated.Text
          key={state === "running" ? step.key : state}
          accessibilityLiveRegion="assertive"
          entering={FadeInDown.duration(320)}
          exiting={FadeOut.duration(120)}
          className="text-center font-display text-[34px] leading-[44px] tracking-tight text-fg"
        >
          {state === "running"
            ? t.breath[step.key]
            : state === "done"
              ? t.breath.doneTitle
              : t.breath.techniques[technique].name}
        </Animated.Text>
        <Text className="max-w-xs text-center text-base leading-6 text-soft">
          {state === "running"
            ? fmt(t.breath.left, { time: clock(Math.max(0, total - elapsed)) })
            : state === "done"
              ? t.breath.doneBody
              : t.breath.techniques[technique].body}
        </Text>
      </View>

      {state === "ready" ? (
        <Animated.View entering={FadeIn.duration(260)} className="gap-5">
          <ChipGroup
            linked
            options={NAMES.map((value) => ({
              value,
              label: t.breath.techniques[value].name,
            }))}
            value={[technique]}
            onChange={(next) => {
              const name = NAMES.find((n) => n === next[0]);
              if (name) setTechnique(name);
            }}
          />
          <Text className="text-sm leading-5 text-muted">{t.breath.hint}</Text>
        </Animated.View>
      ) : null}
      {log.isError ? (
        <Text
          accessibilityRole="alert"
          className="text-center text-sm text-danger"
        >
          {t.error}
        </Text>
      ) : null}
    </Page>
  );
}

/** Le souffle autour de la bulle. */
function Aura({
  air,
  color,
  lag,
}: {
  air: SharedValue<number>;
  color: string;
  lag: number;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: air.get() * lag }],
  }));
  return (
    <MotionView
      style={[
        {
          position: "absolute",
          width: BODY,
          height: BODY,
          backgroundColor: color,
          borderTopLeftRadius: BODY * 0.54,
          borderTopRightRadius: BODY * 0.47,
          borderBottomRightRadius: BODY * 0.53,
          borderBottomLeftRadius: BODY * 0.48,
        },
        style,
      ]}
    />
  );
}

function Bead({
  x,
  y,
  on,
  color,
}: {
  x: number;
  y: number;
  on: boolean;
  color: string;
}) {
  const { colors } = useTheme();
  const full = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    full.set(withSpring(on ? 1 : 0, { damping: 8, stiffness: 160 }));
  }, [full, on]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 0.55 + full.get() * 0.45 }],
  }));
  return (
    <MotionView
      style={[
        {
          position: "absolute",
          left: x - 8,
          top: y - 8,
          width: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: on ? color : mix(colors.bg, color, 0.3),
        },
        style,
      ]}
    />
  );
}

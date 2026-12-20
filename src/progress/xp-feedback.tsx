import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Modal, Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProgressT } from "@/i18n/progress-messages";
import { rpc } from "@/lib/rpc";
import { Button } from "@/ui/button";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { mix } from "@/ui/bubble-icon";
import { useCountUp } from "@/ui/count-up";
import { Droplets } from "@/ui/droplets";
import { Entity } from "@/ui/entity";
import { MotionView } from "@/ui/motion";

import { fmt, PROGRESS_KEY } from "./model";

/** Miroir de XpFeedback (armoni-api/src/progress/service.ts). */
type Feedback = {
  gains: { id: string; amount: number; source: string }[];
  level: number;
  ratio: number;
  levelUp: { level: number; title: string | null } | null;
};

type Toast = {
  id: number;
  amount: number;
  level: number;
  /** Avancée dans le niveau, avant et après ce gain (0 à 1). */
  from: number;
  to: number;
};

/**
 * Retours de progression, jamais intrusifs : après une action réussie (mutation), une petite
 * pastille « +10 XP » monte puis s'efface ; au passage de niveau, un moment court avec le titre.
 * Les gains viennent du serveur (pullXpFeedbackAction), puis sont marqués vus.
 */
export function XpFeedback() {
  const client = useQueryClient();
  const shown = useRef(new Set<string>());
  const levelShown = useRef(0);
  const last = useRef<{ level: number; ratio: number } | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [levelUp, setLevelUp] = useState<Feedback["levelUp"]>(null);

  const pull = useCallback(async () => {
    const feedback = await rpc<Feedback | null>(
      "progress",
      "pullXpFeedbackAction",
    ).catch(() => null);
    if (!feedback) return;
    const fresh = feedback.gains.filter((gain) => !shown.current.has(gain.id));
    for (const gain of fresh) shown.current.add(gain.id);
    const amount = fresh.reduce((sum, gain) => sum + gain.amount, 0);
    const { level, ratio } = feedback;
    if (amount > 0)
      setToast({
        id: Date.now(),
        amount,
        level,
        // Premier gain depuis l'ouverture : on ne sait pas d'où il part, un petit élan suffit.
        from: !last.current
          ? Math.max(0, ratio - 0.15)
          : last.current.level === level
            ? last.current.ratio
            : 0,
        to: ratio,
      });
    last.current = { level, ratio };
    const up =
      feedback.levelUp && feedback.levelUp.level > levelShown.current
        ? feedback.levelUp
        : null;
    if (up) {
      levelShown.current = up.level;
      setLevelUp(up);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    if (fresh.length > 0 || up) {
      void client.invalidateQueries({ queryKey: PROGRESS_KEY });
      void rpc("progress", "markXpSeenAction", {
        ids: fresh.map((gain) => gain.id),
        level: up?.level ?? null,
      }).catch(() => null);
    }
  }, [client]);

  // Au démarrage, au retour dans l'app, et après chaque écriture réussie (un peu après).
  useEffect(() => {
    void pull();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const later = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void pull(), 700);
    };
    const unsubscribe = client.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "success") later();
    });
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") later();
    });
    return () => {
      unsubscribe();
      app.remove();
      if (timer) clearTimeout(timer);
    };
  }, [client, pull]);

  return (
    <>
      {toast ? (
        <XpToast key={toast.id} toast={toast} onDone={() => setToast(null)} />
      ) : null}
      <LevelUpMoment levelUp={levelUp} onClose={() => setLevelUp(null)} />
    </>
  );
}

/** « +10 XP » : le nombre défile et la goutte du niveau se remplit de ce qu'on vient de gagner. */
function XpToast({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const t = useProgressT();
  const amount = useCountUp(toast.amount);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const hide = setTimeout(onDone, 2400);
    return () => clearTimeout(hide);
  }, [onDone]);
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: insets.bottom + 104,
      }}
      className="items-center"
    >
      <Animated.View
        entering={FadeInDown.springify().damping(16)}
        exiting={FadeOutDown.duration(250)}
        accessibilityRole="alert"
        className="flex-row items-center gap-2.5 rounded-full border border-fg/10 bg-surface py-1.5 pl-1.5 pr-5"
      >
        <FillingLevel {...toast} />
        <Text className="font-display text-base text-accent">
          {fmt(t.feedback.gain, { xp: amount })}
        </Text>
      </Animated.View>
    </View>
  );
}

const DROP = 40;

function FillingLevel({ level, from, to }: Toast) {
  const { colors } = useTheme();
  const rise = useSharedValue(from);
  useEffect(() => {
    rise.set(withDelay(250, withSpring(to, { damping: 12, stiffness: 60 })));
  }, [rise, to]);
  const liquid = useAnimatedStyle(() => ({
    transform: [{ translateY: DROP * (1 - Math.min(1, rise.get())) }],
  }));
  return (
    <View>
      <Droplets size={DROP} color={colors.accent} delay={300} reach={0.5} />
      <View
        className="items-center justify-center overflow-hidden"
        style={{
          width: DROP,
          height: DROP,
          backgroundColor: mix(colors.surface, colors.accent, 0.15),
          borderTopLeftRadius: DROP * 0.54,
          borderTopRightRadius: DROP * 0.44,
          borderBottomRightRadius: DROP * 0.52,
          borderBottomLeftRadius: DROP * 0.46,
        }}
      >
        <MotionView
          style={[
            {
              position: "absolute",
              left: 0,
              top: 0,
              width: DROP,
              height: DROP,
              backgroundColor: mix(colors.surface, colors.accent, 0.5),
            },
            liquid,
          ]}
        />
        <Text className="font-display text-base text-fg">{level}</Text>
      </View>
    </View>
  );
}

function LevelUpMoment({
  levelUp,
  onClose,
}: {
  levelUp: Feedback["levelUp"];
  onClose: () => void;
}) {
  const t = useProgressT();
  const { colors } = useTheme();
  return (
    <Modal
      visible={levelUp !== null}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      {levelUp ? (
        <Animated.View
          entering={FadeIn.duration(250)}
          exiting={FadeOut.duration(200)}
          className="flex-1 items-center justify-center gap-6 bg-bg px-8"
        >
          <Backdrop tall />
          <Animated.View entering={ZoomIn.springify().damping(17).delay(150)}>
            <Droplets
              size={128}
              color={colors.accent}
              count={16}
              reach={0.8}
              delay={350}
            />
            <Droplets
              size={128}
              color={colors.entityTint}
              count={11}
              reach={1.2}
              delay={520}
            />
            <Entity size="lg" lively>
              <Text
                className="font-display text-white"
                style={{ fontSize: 56, lineHeight: 72 }}
              >
                {levelUp.level}
              </Text>
            </Entity>
          </Animated.View>
          <Animated.View
            entering={FadeInDown.delay(500).duration(400)}
            className="items-center gap-2"
          >
            <Text className="text-xs font-semibold uppercase tracking-widest text-accent">
              {fmt(t.feedback.levelUp, { level: levelUp.level })}
            </Text>
            <Text className="text-center font-display text-3xl text-fg">
              {levelUp.title ?? t.feedback.newTitle}
            </Text>
          </Animated.View>
          <Animated.View entering={FadeIn.delay(900)}>
            <Button
              label={t.feedback.close}
              variant="secondary"
              onPress={onClose}
            />
          </Animated.View>
        </Animated.View>
      ) : (
        <Pressable onPress={onClose} />
      )}
    </Modal>
  );
}

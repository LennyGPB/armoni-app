import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Modal, Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProgressT } from "@/i18n/progress-messages";
import { rpc } from "@/lib/rpc";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { BoltIcon } from "@/ui/icons";

import { fmt, PROGRESS_KEY } from "./model";

/** Miroir de XpFeedback (armoni-api/src/progress/service.ts). */
type Feedback = {
  gains: { id: string; amount: number; source: string }[];
  level: number;
  ratio: number;
  levelUp: { level: number; title: string | null } | null;
};

type Toast = { id: number; amount: number };

/**
 * Retours de progression, jamais intrusifs : après une action réussie (mutation), une petite
 * pastille « +10 XP » monte puis s'efface ; au passage de niveau, un moment court avec le titre.
 * Les gains viennent du serveur (pullXpFeedbackAction), puis sont marqués vus.
 */
export function XpFeedback() {
  const client = useQueryClient();
  const shown = useRef(new Set<string>());
  const levelShown = useRef(0);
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
    if (amount > 0) setToast({ id: Date.now(), amount });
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
        <XpToast
          key={toast.id}
          amount={toast.amount}
          onDone={() => setToast(null)}
        />
      ) : null}
      <LevelUpMoment levelUp={levelUp} onClose={() => setLevelUp(null)} />
    </>
  );
}

function XpToast({ amount, onDone }: { amount: number; onDone: () => void }) {
  const t = useProgressT();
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
        className="flex-row items-center gap-2.5 rounded-full border border-fg/10 bg-surface py-2 pl-2 pr-4"
      >
        <Entity size={26} lively />
        <Text className="font-display text-base text-accent">
          {fmt(t.feedback.gain, { xp: amount })}
        </Text>
      </Animated.View>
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
          className="flex-1 items-center justify-center gap-6 bg-bg/95 px-8"
        >
          <Animated.View entering={ZoomIn.springify().damping(10).delay(150)}>
            <Entity size="lg" lively>
              <BoltIcon size={40} color="rgba(255,255,255,0.92)" />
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

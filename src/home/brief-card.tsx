import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { useBrainT } from "@/i18n/brain-messages";
import { api } from "@/lib/api";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Droplets } from "@/ui/droplets";
import { Entity } from "@/ui/entity";
import { MoonIcon, SparkIcon, SunIcon } from "@/ui/icons";
import { Skeleton } from "@/ui/skeleton";

import { Embossed, usePop } from "./blob";
import { DayThread } from "./day-thread";
import {
  dayCount,
  useBrief,
  useHomeT,
  type BriefSegment,
  type HomeData,
} from "./model";

function Segments({
  segments,
  title = false,
}: {
  segments: BriefSegment[];
  /** Dans le titre, les mots forts gardent la police du titre. */
  title?: boolean;
}) {
  return segments.map((segment, i) => (
    <Text
      key={i}
      className={segment.strong && !title ? "font-semibold text-fg" : undefined}
    >
      {segment.text}
    </Text>
  ));
}

/** Les trois gouttes de la bulle de pensée : de plus en plus grosses, de plus en plus haut. */
const DROPS = [
  { left: 0, bottom: 16, size: 6 },
  { left: 10, bottom: 24, size: 10 },
  { left: 26, bottom: 34, size: 14 },
];

function ThoughtDrops() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{ width: 48, height: 56, marginLeft: -4 }}
    >
      {DROPS.map((drop) => (
        <LinearGradient
          key={drop.left}
          colors={[colors.entityPearl, colors.entityTint, colors.entityDeep]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={{
            position: "absolute",
            left: drop.left,
            bottom: drop.bottom,
            width: drop.size,
            height: drop.size,
            borderRadius: drop.size / 2,
          }}
        />
      ))}
    </View>
  );
}

/** « Journée libre » : la bulle de pensée de l'entité (verre, contour organique, soleil 3D). */
function FreeDayBubble({ label }: { label: string }) {
  return (
    <View
      className="h-11 flex-row items-center gap-2.5 border border-fg/10 bg-surface/60 pl-2 pr-5"
      style={{
        transform: [{ translateY: -8 }],
        borderTopLeftRadius: 24,
        borderTopRightRadius: 22,
        borderBottomRightRadius: 26,
        borderBottomLeftRadius: 20,
      }}
    >
      <BubbleIcon tone="entity" icon={SunIcon} size={28} />
      <Text className="font-semibold text-sm text-fg">{label}</Text>
    </View>
  );
}

/**
 * Tête de l'accueil : l'entité (soleil, lune, étincelle quand tout est fait ; un tap ouvre
 * « Mon cerveau ») d'où part le fil de la journée, puis le brief : un titre et une phrase, le
 * reste au tap. Marqué comme lu dès qu'il s'affiche.
 */
export function BriefCard({ home }: { home: HomeData | undefined }) {
  const t = useHomeT();
  const tb = useBrainT();
  const { data: brief, isPending, isError } = useBrief();

  useEffect(() => {
    if (brief && !brief.read)
      void api(`/home/brief/${brief.id}/read`, { method: "POST" }).catch(
        () => {},
      );
  }, [brief]);

  const { done, total } = home ? dayCount(home) : { done: 0, total: 0 };
  const { style: popStyle, pop } = usePop();
  const seen = useRef(done);
  const [open, setOpen] = useState(false);
  const { colors } = useTheme();
  // Dernière case cochée sous nos yeux (pas une journée déjà finie à l'ouverture) : on fête ça.
  const all = total > 0 && done === total;
  const [was, setWas] = useState<{ ready: boolean; all: boolean }>({
    ready: false,
    all: false,
  });
  const [cheer, setCheer] = useState(0);
  if (was.ready !== !!home || was.all !== all) {
    setWas({ ready: !!home, all });
    if (was.ready && all) setCheer(cheer + 1);
  }
  useEffect(() => {
    if (cheer > 0)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [cheer]);
  // L'entité sursaute quand une case se coche.
  useEffect(() => {
    if (done > seen.current) pop();
    seen.current = done;
  }, [done, pop]);
  const hour = new Date().getHours();
  const icon = all ? SparkIcon : hour >= 6 && hour < 18 ? SunIcon : MoonIcon;

  const [headline, ...rest] = brief?.sentences ?? [];
  return (
    <View className="gap-5" accessibilityLabel={t.brief.label}>
      <View style={{ height: 88 }} className="flex-row items-center">
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={tb.brain.askTitle}
          onPress={() => router.push("/brain")}
          className="z-10 active:opacity-80"
        >
          {cheer > 0 ? (
            <Droplets
              key={cheer}
              size={84}
              color={colors.accent}
              count={14}
              reach={0.8}
              delay={250}
            />
          ) : null}
          <Animated.View style={popStyle}>
            <Entity size={84} lively>
              <Embossed icon={icon} size={32} />
            </Entity>
          </Animated.View>
        </Pressable>
        {total > 0 ? (
          <DayThread done={done} total={total} cheer={cheer} />
        ) : brief?.freeDay ? (
          <>
            <ThoughtDrops />
            <FreeDayBubble label={t.brief.freeDay} />
          </>
        ) : null}
      </View>

      {isError ? null : isPending ? (
        <View className="gap-3 py-1" accessibilityLabel={t.brief.loading}>
          <Skeleton width="100%" height={20} />
          <Skeleton width="92%" height={20} />
          <Skeleton width="60%" height={20} />
        </View>
      ) : headline ? (
        <View className="gap-3">
          <Animated.Text
            entering={FadeIn.duration(400)}
            className="font-display text-[30px] leading-[38px] tracking-tight text-fg"
          >
            <Segments segments={headline} title />
          </Animated.Text>
          {rest.length > 0 ? (
            <Animated.View
              entering={FadeInDown.delay(450).duration(500)}
              layout={LinearTransition}
            >
              <Pressable
                accessibilityRole={rest.length > 1 ? "button" : "text"}
                accessibilityState={
                  rest.length > 1 ? { expanded: open } : undefined
                }
                disabled={rest.length < 2}
                onPress={() => setOpen((o) => !o)}
              >
                <Text className="text-base leading-6 text-soft">
                  {(open ? rest : rest.slice(0, 1)).map((sentence, i) => (
                    <Segments
                      key={i}
                      segments={[...sentence, { text: " ", strong: false }]}
                    />
                  ))}
                  {rest.length > 1 && !open ? (
                    <Text className="font-semibold text-accent">•••</Text>
                  ) : null}
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

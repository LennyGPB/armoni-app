import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { useBrainT } from "@/i18n/brain-messages";
import { api } from "@/lib/api";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import { SunIcon } from "@/ui/icons";
import { Skeleton } from "@/ui/skeleton";

import { useBrief, useHomeT, type BriefSegment } from "./model";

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
 * Le brief du jour (comme le web) : l'entité (un tap ouvre « Mon cerveau »), puis la première
 * phrase en titre et les suivantes qui apparaissent une à une. Marqué comme lu dès qu'il s'affiche.
 */
export function BriefCard() {
  const t = useHomeT();
  const tb = useBrainT();
  const { data: brief, isPending, isError } = useBrief();

  useEffect(() => {
    if (brief && !brief.read)
      void api(`/home/brief/${brief.id}/read`, { method: "POST" }).catch(
        () => {},
      );
  }, [brief]);

  if (isError) return null;

  const [headline, ...rest] = brief?.sentences ?? [];
  return (
    <View className="gap-5" accessibilityLabel={t.brief.label}>
      <View className="h-14 flex-row items-center">
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={tb.brain.askTitle}
          onPress={() => router.push("/brain")}
          className="active:opacity-80"
        >
          <Entity size={56} lively />
        </Pressable>
        {brief?.freeDay ? (
          <>
            <ThoughtDrops />
            <FreeDayBubble label={t.brief.freeDay} />
          </>
        ) : null}
      </View>

      {isPending ? (
        <View className="gap-3 py-1" accessibilityLabel={t.brief.loading}>
          <Skeleton width="100%" height={20} />
          <Skeleton width="92%" height={20} />
          <Skeleton width="60%" height={20} />
        </View>
      ) : headline ? (
        <View className="gap-3">
          <Animated.Text
            entering={FadeIn.duration(400)}
            className="font-display text-2xl leading-[29px] tracking-tight text-fg"
          >
            <Segments segments={headline} title />
          </Animated.Text>
          {rest.length > 0 ? (
            <Animated.Text
              entering={FadeInDown.delay(450).duration(500)}
              className="text-[17px] leading-7 text-soft"
            >
              {rest.map((sentence, i) => (
                <Segments
                  key={i}
                  segments={[...sentence, { text: " ", strong: false }]}
                />
              ))}
            </Animated.Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

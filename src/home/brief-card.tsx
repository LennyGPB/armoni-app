import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { api } from "@/lib/api";
import { Entity } from "@/ui/entity";
import { Skeleton } from "@/ui/skeleton";

import { useBrief, useHomeT, type BriefSegment } from "./model";

function Segments({ segments }: { segments: BriefSegment[] }) {
  return segments.map((segment, i) => (
    <Text
      key={i}
      className={segment.strong ? "font-semibold text-fg" : undefined}
    >
      {segment.text}
    </Text>
  ));
}

/**
 * Le brief du jour : la première phrase en titre, les suivantes apparaissent une à une.
 * Marqué comme lu dès qu'il s'affiche.
 */
export function BriefCard() {
  const t = useHomeT();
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
    <View className="gap-4">
      <View className="flex-row items-center gap-2.5">
        <Entity size="xs" />
        <Text className="text-sm font-semibold text-accent">
          {t.brief.label}
        </Text>
        {brief?.freeDay ? (
          <View className="rounded-full bg-accent/12 px-2.5 py-0.5">
            <Text className="text-xs font-semibold text-accent">
              {t.brief.freeDay}
            </Text>
          </View>
        ) : null}
      </View>

      {isPending ? (
        <View className="gap-3" accessibilityLabel={t.brief.loading}>
          <Skeleton width="92%" height={26} />
          <Skeleton width="70%" height={26} />
          <Skeleton width="55%" height={16} />
        </View>
      ) : headline ? (
        <View className="gap-3">
          <Animated.Text
            entering={FadeIn.duration(400)}
            className="font-display text-[26px] leading-9 tracking-tight text-fg"
          >
            <Segments segments={headline} />
          </Animated.Text>
          {rest.map((sentence, i) => (
            <Animated.Text
              key={i}
              entering={FadeInDown.delay(500 + i * 450).duration(400)}
              className="text-base leading-6 text-soft"
            >
              <Segments segments={sentence} />
            </Animated.Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

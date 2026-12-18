import { router, type Href } from "expo-router";
import { Fragment, useRef, useState, type ComponentRef } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useRoutinesT } from "@/i18n/routines-messages";
import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { TonePill } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ChipGroup } from "@/ui/chips";
import { DumbbellIcon, PencilIcon } from "@/ui/icons";
import { NECK, OutlineNeck } from "@/ui/neck";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

import { fmt, target, weekdayName, type PlanSession } from "./model";

/** Marge de l'écran (`Page`), et bout de la carte suivante qui dépasse. */
const MARGIN = 20;
const PEEK = 18;

/** Séance d'aujourd'hui, sinon la prochaine de la semaine, sinon la première. */
function firstIndex(sessions: PlanSession[]): number {
  const today = new Date().getDay() || 7;
  return Math.max(
    0,
    sessions.findIndex((s) => s.day >= today),
  );
}

/** Les séances de la semaine, une carte à la fois : on glisse, ou on touche un jour. */
export function SessionSlider({ sessions }: { sessions: PlanSession[] }) {
  const { width: screen } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [start] = useState(() => firstIndex(sessions));
  const [index, setIndex] = useState(start);
  const single = sessions.length === 1;
  const width = screen - MARGIN * 2 - (single ? 0 : NECK + PEEK - MARGIN);
  const step = width + NECK;
  const current = sessions[Math.min(index, sessions.length - 1)];

  return (
    <View className="gap-4">
      {!single ? (
        <ChipGroup
          linked
          options={sessions.map((s) => ({
            value: s.id,
            label: weekdayName(s.day, "short"),
          }))}
          value={[current.id]}
          onChange={([id]) => {
            const next = sessions.findIndex((s) => s.id === id);
            if (next >= 0)
              scroll.current?.scrollTo({ x: next * step, animated: true });
          }}
        />
      ) : null}
      <ScrollView
        ref={scroll}
        horizontal
        scrollEnabled={!single}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={step}
        disableIntervalMomentum
        contentOffset={{ x: start * step, y: 0 }}
        scrollEventThrottle={32}
        onScroll={(e) =>
          setIndex(
            Math.min(
              sessions.length - 1,
              Math.max(0, Math.round(e.nativeEvent.contentOffset.x / step)),
            ),
          )
        }
        style={{ marginHorizontal: -MARGIN }}
        contentContainerStyle={{ paddingHorizontal: MARGIN }}
      >
        {sessions.map((s, i) => (
          <Fragment key={s.id}>
            {i > 0 ? <OutlineNeck side /> : null}
            {/* Toutes à la hauteur de la plus longue : le bouton reste en bas. */}
            <View style={{ width }}>
              <SessionCard session={s} />
            </View>
          </Fragment>
        ))}
      </ScrollView>
    </View>
  );
}

function SessionCard({ session: s }: { session: PlanSession }) {
  const t = useSportT();
  const own = useSportSessionT();
  const moments = useRoutinesT().moments;
  const { colors } = useTheme();
  return (
    <ToneBlock
      grow
      tone="sport"
      icon={DumbbellIcon}
      title={`${weekdayName(s.day)}${s.moment ? ` · ${moments[s.moment]}` : ""}`}
      aside={
        <TonePill
          label={`${s.custom ? `${own.mine} · ` : ""}${s.durationMin} min`}
          color={colors.sport}
        />
      }
    >
      <View className="gap-1">
        <Text className="font-display text-xl text-fg">{s.title}</Text>
        {s.focus ? <Text className="text-sm text-muted">{s.focus}</Text> : null}
      </View>
      <ThreadList
        color={colors.sport}
        items={s.exercises.map((e, i) => ({
          key: `${i}-${e.key}`,
          content: (
            <View className="gap-0.5">
              <View className="flex-row items-baseline justify-between gap-3">
                <Text className="flex-1 font-medium text-base text-fg">
                  {e.name}
                </Text>
                <Text className="font-display text-sm text-sport">
                  {target(e)}
                </Text>
              </View>
              {e.description ? (
                <Text className="text-sm text-muted">{e.description}</Text>
              ) : null}
              <Text className="text-xs text-muted">
                {fmt(t.program.rest, { seconds: e.restSec })}
              </Text>
            </View>
          ),
        }))}
      />
      <View className="flex-row mt-auto items-center gap-3 pt-2">
        <Button
          label={own.start}
          variant="secondary"
          className="flex-1"
          onPress={() =>
            router.push({
              pathname: "/sport/session",
              params: { id: s.id },
            } as Href)
          }
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={fmt(own.editLabel, {
            name: s.title,
          })}
          onPress={() =>
            router.push({
              pathname: "/sport/edit",
              params: { id: s.id },
            } as Href)
          }
          className="size-14 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
        >
          <PencilIcon size={20} color={colors.fg} />
        </Pressable>
      </View>
    </ToneBlock>
  );
}

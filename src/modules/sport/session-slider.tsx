import { router, type Href } from "expo-router";
import { Fragment, useRef, useState, type ComponentRef } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { useRoutinesT } from "@/i18n/routines-messages";
import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { TonePill } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { ChevronDownIcon, DumbbellIcon, PencilIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { NECK, OutlineNeck } from "@/ui/neck";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";
import { WeekThread } from "@/ui/week-thread";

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

/**
 * La semaine type : sept jours qui se touchent (une séance, ou « + » un jour libre), la séance
 * du jour choisi, et un seul bouton pour la lancer. On glisse d'une séance à l'autre.
 */
export function SessionSlider({ sessions }: { sessions: PlanSession[] }) {
  const t = useSportT();
  const own = useSportSessionT();
  const { colors } = useTheme();
  const { width: screen } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const known = useRef<string[] | null>(null);
  const [start] = useState(() => firstIndex(sessions));
  const [index, setIndex] = useState(start);
  const single = sessions.length === 1;
  const width = screen - MARGIN * 2 - (single ? 0 : NECK + PEEK - MARGIN);
  const step = width + NECK;
  const current = sessions[Math.min(index, sessions.length - 1)];
  const goTo = (next: number) =>
    scroll.current?.scrollTo({ x: next * step, animated: true });

  return (
    <View className="gap-5">
      <WeekThread
        color={colors.sport}
        icon={DumbbellIcon}
        days={[1, 2, 3, 4, 5, 6, 7].map((day) => {
          const session = sessions.find((s) => s.day === day);
          const name = weekdayName(day);
          return {
            key: String(day),
            letter: name.slice(0, 1),
            accessibilityLabel: session
              ? `${name} : ${session.title}`
              : fmt(own.addOn, { day: name }),
            state: !session ? "add" : session === current ? "picked" : "next",
            today: session === current,
          };
        })}
        onPress={(key) => {
          const next = sessions.findIndex((s) => String(s.day) === key);
          if (next >= 0) goTo(next);
          else
            router.push({
              pathname: "/sport/edit",
              params: { day: key },
            } as Href);
        }}
      />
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
        // Séance tout juste créée : on va la voir.
        onContentSizeChange={() => {
          const before = known.current;
          known.current = sessions.map((s) => s.id);
          const added = before
            ? sessions.findIndex((s) => !before.includes(s.id))
            : -1;
          if (added >= 0) goTo(added);
        }}
        style={{ marginHorizontal: -MARGIN }}
        contentContainerStyle={{ paddingHorizontal: MARGIN }}
      >
        {sessions.map((s, i) => (
          <Fragment key={s.id}>
            {i > 0 ? <OutlineNeck side /> : null}
            {/* Toutes à la hauteur de la plus longue. */}
            <View style={{ width }}>
              <SessionCard session={s} />
            </View>
          </Fragment>
        ))}
      </ScrollView>
      <LiquidButton
        label={t.today.start}
        onPress={() =>
          router.push({
            pathname: "/sport/session",
            params: { id: current.id },
          } as Href)
        }
      />
    </View>
  );
}

function SessionCard({ session: s }: { session: PlanSession }) {
  const t = useSportT();
  const own = useSportSessionT();
  const moments = useRoutinesT().moments;
  const { colors } = useTheme();
  /** Exercice déplié (exécution, repos) : un seul à la fois. */
  const [open, setOpen] = useState<number | null>(null);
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
      <View className="flex-row items-center gap-3 pt-1">
        <View className="flex-1 gap-1">
          <Text className="font-display text-2xl text-fg">{s.title}</Text>
          {s.focus ? (
            <Text className="text-sm text-muted">{s.focus}</Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={fmt(own.editLabel, { name: s.title })}
          hitSlop={6}
          onPress={() =>
            router.push({
              pathname: "/sport/edit",
              params: { id: s.id },
            } as Href)
          }
          className="size-11 items-center justify-center rounded-full border border-fg/8 bg-surface active:opacity-60"
        >
          <PencilIcon size={18} color={colors.fg} />
        </Pressable>
      </View>
      <ThreadList
        color={colors.sport}
        items={s.exercises.map((e, i) => ({
          key: `${i}-${e.key}`,
          accessibilityLabel: fmt(own.details, { name: e.name }),
          onPress: () => setOpen(open === i ? null : i),
          content: (
            <View className="gap-1">
              <View className="flex-row items-center gap-2">
                <Text className="flex-1 font-medium text-base text-fg">
                  {e.name}
                </Text>
                <Text className="font-display text-sm text-sport">
                  {target(e)}
                </Text>
                <View
                  style={{
                    transform: [{ rotate: open === i ? "180deg" : "0deg" }],
                  }}
                >
                  <ChevronDownIcon size={14} color={colors.muted} />
                </View>
              </View>
              {open === i ? (
                <Animated.View entering={FadeIn.duration(200)}>
                  <Text className="text-sm leading-5 text-muted">
                    {[
                      e.description,
                      fmt(t.program.rest, { seconds: e.restSec }),
                    ]
                      .filter(Boolean)
                      .join("\n")}
                  </Text>
                </Animated.View>
              ) : null}
            </View>
          ),
        }))}
      />
    </ToneBlock>
  );
}

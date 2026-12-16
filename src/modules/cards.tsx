import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { MODULES, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { ArrowRightIcon } from "@/ui/icons";
import { Liquid } from "@/ui/liquid";
import { SkeletonCard } from "@/ui/skeleton";

/** Données renvoyées par GET /views/cards (une entrée par module actif). */
type CardData = {
  ROUTINES: {
    habits: number;
    due: number;
    done: number;
    best: { name: string; count: number; unit: "days" | "weeks" } | null;
  };
  READING: {
    current: {
      title: string;
      author: string | null;
      eveningsLeft: number | null;
      progress: number;
    } | null;
    reco: { title: string; author: string | null } | null;
  };
  BUDGET: {
    currency: string;
    spent: number;
    envelope: { amount: number; ratio: number } | null;
    goal: { name: string; percent: number } | null;
  };
  SPORT: {
    hasPlan: boolean;
    today: { title: string; durationMin: number } | null;
    todayDone: boolean;
    done: number;
    planned: number;
  };
  FOOD: {
    hasPlan: boolean;
    tonight: { title: string; minutes: number } | null;
    toBuy: number;
  };
  TRAVEL: {
    ideas: number;
    trip: {
      id: string;
      title: string;
      ongoing: boolean;
      countdown: number;
      preparation: number;
    } | null;
  };
};
type Card = {
  [K in ModuleKey]: { key: K; data: CardData[K] | null };
}[ModuleKey];

export const CARDS_KEY = ["cards"] as const;

export function useCards() {
  return useQuery({
    queryKey: CARDS_KEY,
    queryFn: () => api<{ cards: Card[] }>("/views/cards"),
  });
}

export const MODULE_ROUTES: Record<ModuleKey, Href> = {
  ROUTINES: "/routines" as Href,
  READING: "/reading" as Href,
  BUDGET: "/budget" as Href,
  SPORT: "/sport" as Href,
  FOOD: "/food" as Href,
  TRAVEL: "/travel" as Href,
};

const fmt = (template: string, values: Record<string, string | number> = {}) =>
  formatIcu(template, values, deviceLocale);

export function money(minor: number, currency: string) {
  return new Intl.NumberFormat(deviceLocale, {
    style: "currency",
    currency,
    maximumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

type CardView = {
  label: string;
  title: string;
  detail?: string;
  figure?: string;
  fill?: number;
  muted?: boolean;
  href: Href;
};

function describe(
  card: Card,
  t: ReturnType<typeof useModuleCardsT>,
): CardView | null {
  const href = MODULE_ROUTES[card.key];
  if (!card.data) return null;
  switch (card.key) {
    case "ROUTINES": {
      const d = card.data;
      const base = { label: t.routines.label, href };
      if (d.habits === 0)
        return {
          ...base,
          title: t.routines.emptyTitle,
          detail: t.routines.emptyDetail,
          muted: true,
        };
      return {
        ...base,
        title:
          d.due === 0
            ? t.routines.restDay
            : d.done === d.due
              ? t.routines.allDone
              : fmt(t.routines.todo, { count: d.due - d.done }),
        detail: d.best
          ? fmt(
              d.best.unit === "weeks"
                ? t.routines.bestWeeks
                : t.routines.bestDays,
              {
                name: d.best.name,
                count: d.best.count,
              },
            )
          : undefined,
        figure: d.due > 0 ? `${d.done}/${d.due}` : undefined,
        fill: d.due > 0 ? Math.round((d.done / d.due) * 100) : undefined,
      };
    }
    case "READING": {
      const d = card.data;
      const base = { label: t.reading.label, href };
      if (d.current)
        return {
          ...base,
          title: d.current.title,
          detail:
            d.current.eveningsLeft !== null
              ? fmt(t.eveningsLeft, { count: d.current.eveningsLeft })
              : (d.current.author ?? undefined),
          figure: fmt(t.percent, { percent: d.current.progress }),
          fill: d.current.progress,
        };
      if (d.reco)
        return {
          ...base,
          title: d.reco.title,
          detail: [t.reading.recoFor, d.reco.author]
            .filter(Boolean)
            .join(" · "),
        };
      return {
        ...base,
        title: t.reading.emptyTitle,
        detail: t.reading.emptyDetail,
        muted: true,
      };
    }
    case "BUDGET": {
      const d = card.data;
      const m = (minor: number) => money(minor, d.currency);
      return {
        label: t.budget.label,
        href,
        title: d.envelope
          ? fmt(t.budget.spentOf, {
              spent: m(d.spent),
              envelope: m(d.envelope.amount),
            })
          : fmt(t.budget.spent, { spent: m(d.spent) }),
        detail: d.goal ? fmt(t.budget.goal, d.goal) : t.budget.week,
        figure: d.envelope
          ? `${Math.round(d.envelope.ratio * 100)} %`
          : undefined,
        fill: d.envelope
          ? Math.min(100, Math.round(d.envelope.ratio * 100))
          : undefined,
      };
    }
    case "SPORT": {
      const d = card.data;
      const base = { label: t.sport.label, href };
      if (!d.hasPlan)
        return {
          ...base,
          title: t.sport.noPlan,
          detail: t.sport.noPlanDetail,
          muted: true,
        };
      return {
        ...base,
        title: d.today
          ? d.today.title
          : d.todayDone
            ? t.sport.done
            : t.sport.rest,
        detail: d.today
          ? fmt(t.sport.minutes, { count: d.today.durationMin })
          : undefined,
        figure: `${d.done}/${d.planned}`,
        fill: d.planned > 0 ? Math.round((d.done / d.planned) * 100) : 0,
      };
    }
    case "FOOD": {
      const d = card.data;
      return {
        label: t.food.label,
        href,
        title: d.tonight
          ? d.tonight.title
          : d.hasPlan
            ? t.food.nothing
            : t.food.noPlan,
        detail: d.toBuy > 0 ? fmt(t.food.toBuy, { count: d.toBuy }) : undefined,
        figure: d.tonight
          ? fmt(t.food.minutes, { count: d.tonight.minutes })
          : undefined,
        muted: !d.hasPlan,
      };
    }
    case "TRAVEL": {
      const d = card.data;
      if (!d.trip)
        return {
          label: t.travel.label,
          href,
          title: t.travel.none,
          detail: fmt(t.travel.noneDetail, { count: d.ideas }),
          muted: true,
        };
      return {
        label: t.travel.label,
        href: `/travel/${d.trip.id}` as Href,
        title: d.trip.title,
        detail: d.trip.ongoing
          ? t.travel.ongoing
          : fmt(t.travel.countdown, { count: d.trip.countdown }),
        figure: `${d.trip.preparation} %`,
        fill: d.trip.preparation,
      };
    }
  }
}

/**
 * Une carte de module (comme fluid-web) : pas de fond, bordure à la couleur du module,
 * goutte + nom, bulle 3D en haut à droite, chiffre, titre, détail + flèche ; un liquide
 * monte selon la progression.
 */
function ModuleCard({
  moduleKey,
  view,
}: {
  moduleKey: ModuleKey;
  view: CardView;
}) {
  const { colors } = useTheme();
  const def = MODULES[moduleKey];
  const tone = colors[def.tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${view.label} : ${view.title}`}
      onPress={() => router.push(view.href)}
      className="h-44 overflow-hidden rounded-4xl active:opacity-80"
      style={{ borderWidth: 1, borderColor: `${tone}55` }}
    >
      {view.fill !== undefined ? (
        <Liquid fill={view.fill} color={tone} />
      ) : null}
      <View
        style={{
          position: "absolute",
          top: 16,
          right: 20,
          opacity: view.muted ? 0.5 : 1,
        }}
      >
        <BubbleIcon tone={def.tone} icon={def.icon} size={68} />
      </View>
      <View className="flex-1 justify-between p-5">
        <View className="flex-row items-center gap-2 pt-1">
          {/* Une goutte à la couleur du module, puis son nom. */}
          <View
            style={{
              width: 8,
              height: 8,
              backgroundColor: tone,
              borderTopLeftRadius: 4,
              borderBottomLeftRadius: 4,
              borderBottomRightRadius: 4,
              transform: [{ rotate: "45deg" }],
            }}
          />
          <Text className="text-sm font-semibold" style={{ color: tone }}>
            {view.label}
          </Text>
        </View>
        <View className="gap-1">
          {view.figure ? (
            <Text className="font-display text-2xl" style={{ color: tone }}>
              {view.figure}
            </Text>
          ) : null}
          <Text
            className={`font-display text-xl leading-6 ${view.muted ? "text-soft" : "text-fg"}`}
            numberOfLines={2}
          >
            {view.title}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text className="flex-1 text-sm text-muted" numberOfLines={1}>
              {view.detail ?? ""}
            </Text>
            <ArrowRightIcon size={16} color={tone} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** Les cartes des modules actifs, dans l'ordre de l'utilisateur. */
export function ModuleCards() {
  const t = useModuleCardsT();
  const { data, isPending } = useCards();
  if (isPending)
    return (
      <View className="gap-3">
        <SkeletonCard lines={1} />
        <SkeletonCard lines={1} />
      </View>
    );
  const cards = (data?.cards ?? [])
    .map((card) => ({ key: card.key, view: describe(card, t) }))
    .filter((c): c is { key: ModuleKey; view: CardView } => c.view !== null);
  if (cards.length === 0) return null;
  return (
    <View className="gap-3">
      {cards.map((card, i) => (
        <Animated.View
          key={card.key}
          entering={FadeInDown.delay(i * 60).duration(300)}
        >
          <ModuleCard moduleKey={card.key} view={card.view} />
        </Animated.View>
      ))}
    </View>
  );
}

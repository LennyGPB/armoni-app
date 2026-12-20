import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { rpcOk } from "@/lib/rpc";
import { MODULES, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { ArrowRightIcon } from "@/ui/icons";
import { Liquid } from "@/ui/liquid";
import { LoadError } from "@/ui/load-error";
import { GAP } from "@/ui/gap";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { SortableList } from "@/ui/sortable";

import { formatMinutes } from "./life";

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
  MENTAL: {
    mood: 1 | 2 | 3 | 4 | 5 | null;
    busy: boolean;
    breathed: boolean;
    gratitudes: number;
  };
  SLEEP: {
    last: { durationMin: number | null; quality: number | null } | null;
    averageMin: number | null;
    goalMin: number;
  };
  PETS: {
    names: string[];
    mealsLeft: number;
    next: {
      pet: string;
      kind: keyof (typeof LIFE_MESSAGES)["fr"]["care"];
      title: string | null;
      inDays: number;
    } | null;
  };
  COUPLE: {
    partner: string | null;
    date: { title: string; inDays: number } | null;
    outing: { text: string; inDays: number } | null;
    wishes: number;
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
  MENTAL: "/mental" as Href,
  SLEEP: "/sleep" as Href,
  PETS: "/pets" as Href,
  COUPLE: "/couple" as Href,
};

const fmt = (template: string, values: Record<string, string | number> = {}) =>
  formatIcu(template, values, deviceLocale);

/** « demain », « dans 12 jours », « en retard ». */
export function whenIn(days: number) {
  const t = LIFE_MESSAGES[deviceLocale].cards;
  if (days < 0) return t.late;
  return days === 0 ? t.today : fmt(t.inDays, { count: days });
}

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
    case "MENTAL": {
      const d = card.data;
      const life = LIFE_MESSAGES[deviceLocale];
      return {
        label: life.registry.MENTAL.name,
        href,
        title: d.mood
          ? life.cards.mood[`${d.mood}`]
          : d.busy && !d.breathed
            ? life.cards.busy
            : life.cards.askMood,
        detail: fmt(life.cards.gratitudes, { count: d.gratitudes }),
        fill: d.mood ? d.mood * 20 : undefined,
      };
    }
    case "SLEEP": {
      const d = card.data;
      const life = LIFE_MESSAGES[deviceLocale];
      const slept = d.last?.durationMin ?? null;
      return {
        label: life.registry.SLEEP.name,
        href,
        title: slept
          ? fmt(life.cards.night, { time: formatMinutes(slept) })
          : life.cards.askNight,
        detail: d.averageMin
          ? fmt(life.cards.average, { time: formatMinutes(d.averageMin) })
          : undefined,
        fill: slept
          ? Math.min(100, Math.round((slept / d.goalMin) * 100))
          : undefined,
      };
    }
    case "PETS": {
      const d = card.data;
      const life = LIFE_MESSAGES[deviceLocale];
      const base = { label: life.registry.PETS.name, href };
      if (d.names.length === 0)
        return {
          ...base,
          title: life.cards.noPet,
          detail: life.cards.noPetDetail,
          muted: true,
        };
      const care = d.next
        ? fmt(life.cards.care, {
            title: d.next.title ?? life.care[d.next.kind],
            when: whenIn(d.next.inDays),
          })
        : undefined;
      // Un soin proche passe devant les repas.
      const urgent = d.next !== null && d.next.inDays <= 7;
      const meals =
        d.mealsLeft > 0
          ? fmt(life.cards.meals, { count: d.mealsLeft })
          : life.cards.fed;
      return {
        ...base,
        title: urgent && care ? care : meals,
        detail: urgent ? `${d.next?.pet} · ${meals}` : (care ?? undefined),
      };
    }
    case "COUPLE": {
      const d = card.data;
      const life = LIFE_MESSAGES[deviceLocale];
      const next = [
        d.date && { title: d.date.title, inDays: d.date.inDays },
        d.outing && { title: d.outing.text, inDays: d.outing.inDays },
      ]
        .filter((x) => x !== null)
        .sort((a, b) => a.inDays - b.inDays)[0];
      const base = {
        label: life.registry.COUPLE.name,
        href,
        detail: next
          ? whenIn(next.inDays)
          : d.wishes > 0
            ? fmt(life.cards.wishes, { count: d.wishes })
            : life.cards.noDateDetail,
      };
      return next
        ? { ...base, title: next.title }
        : { ...base, title: life.cards.noDate, muted: true };
    }
  }
}

/**
 * Une carte de module : la bulle 3D, le nom et l'essentiel, le chiffre en face ; un liquide
 * monte derrière selon la progression. Bordure à la couleur du module.
 */
function ModuleCard({
  moduleKey,
  view,
  onMove,
}: {
  moduleKey: ModuleKey;
  view: CardView;
  /** Lecteur d'écran : monter (-1) ou descendre (1) sans glisser. */
  onMove: (by: -1 | 1) => void;
}) {
  const t = LIFE_MESSAGES[deviceLocale].cards;
  const { colors } = useTheme();
  const def = MODULES[moduleKey];
  const tone = colors[def.tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${view.label} : ${view.title}`}
      accessibilityActions={[
        { name: "up", label: t.moveUp },
        { name: "down", label: t.moveDown },
      ]}
      onAccessibilityAction={(e) =>
        onMove(e.nativeEvent.actionName === "up" ? -1 : 1)
      }
      onPress={() => router.push(view.href)}
      className="overflow-hidden rounded-4xl active:opacity-80"
      style={{ minHeight: 112, borderWidth: 1, borderColor: `${tone}55` }}
    >
      {view.fill !== undefined ? (
        <Liquid fill={view.fill} color={tone} />
      ) : null}
      <View className="flex-1 flex-row items-center gap-4 py-4 pl-4 pr-5">
        <View style={{ opacity: view.muted ? 0.6 : 1 }}>
          <BubbleIcon tone={def.tone} icon={def.icon} size={64} />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="text-sm font-semibold" style={{ color: tone }}>
            {view.label}
          </Text>
          <Text
            className={`font-display text-lg leading-6 tracking-tight ${view.muted ? "text-soft" : "text-fg"}`}
            numberOfLines={2}
          >
            {view.title}
          </Text>
          {view.detail ? (
            <Text className="text-sm text-muted" numberOfLines={1}>
              {view.detail}
            </Text>
          ) : null}
        </View>
        {view.figure ? (
          <Text className="font-display text-2xl" style={{ color: tone }}>
            {view.figure}
          </Text>
        ) : (
          <ArrowRightIcon size={18} color={tone} />
        )}
      </View>
    </Pressable>
  );
}

export const TILE_WIDTH = 152;
export const TILE_HEIGHT = 152;

/** Version compacte pour l'accueil : la bulle, le chiffre, et l'essentiel en deux lignes. */
function ModuleTile({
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
      accessibilityLabel={[view.label, view.title, view.figure]
        .filter(Boolean)
        .join(" : ")}
      onPress={() => router.push(view.href)}
      className="justify-between overflow-hidden rounded-4xl p-4 active:opacity-80"
      style={{
        width: TILE_WIDTH,
        height: TILE_HEIGHT,
        borderWidth: 1,
        borderColor: `${tone}55`,
      }}
    >
      {view.fill !== undefined ? (
        <Liquid fill={view.fill} color={tone} />
      ) : null}
      <View className="flex-row items-center justify-between">
        <View style={{ opacity: view.muted ? 0.6 : 1 }}>
          <BubbleIcon tone={def.tone} icon={def.icon} size={44} />
        </View>
        {view.figure ? (
          <Text
            numberOfLines={1}
            className="font-display text-lg"
            style={{ color: tone }}
          >
            {view.figure}
          </Text>
        ) : null}
      </View>
      <View className="gap-0.5">
        <Text
          numberOfLines={1}
          className="font-semibold text-xs"
          style={{ color: tone }}
        >
          {view.label}
        </Text>
        <Text
          numberOfLines={2}
          className={`font-medium text-sm leading-[18px] ${view.muted ? "text-soft" : "text-fg"}`}
        >
          {view.title}
        </Text>
      </View>
    </Pressable>
  );
}

/** Modules actifs, dans l'ordre de l'utilisateur. */
function useCardViews() {
  const t = useModuleCardsT();
  const { data, isPending, refetch } = useCards();
  const cards = (data?.cards ?? [])
    .map((card) => ({ key: card.key, view: describe(card, t) }))
    .filter((c): c is { key: ModuleKey; view: CardView } => c.view !== null);
  return { cards, isPending, failed: !isPending && !data, refetch };
}

/** Rangée de tuiles à faire glisser, jusqu'aux bords de l'écran (marge de `Screen` : 20). */
export function TileSlider({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={TILE_WIDTH + GAP}
      style={{ marginHorizontal: -20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: GAP }}
    >
      {children}
    </ScrollView>
  );
}

/** Accueil : les modules en petites tuiles à faire glisser. */
export function ModuleSlider() {
  const { cards, isPending } = useCardViews();
  if (isPending)
    return (
      <View className="flex-row overflow-hidden" style={{ gap: GAP }}>
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            width={TILE_WIDTH}
            height={TILE_HEIGHT}
            radius={32}
          />
        ))}
      </View>
    );
  if (cards.length === 0) return null;
  return (
    <TileSlider>
      {cards.map((card) => (
        <ModuleTile key={card.key} moduleKey={card.key} view={card.view} />
      ))}
    </TileSlider>
  );
}

/** Enregistre l'ordre choisi ; l'écran (et l'accueil) le prennent tout de suite. */
function useReorder() {
  const client = useQueryClient();
  return useMutation({
    scope: { id: "modules-order" },
    mutationFn: (keys: ModuleKey[]) =>
      rpcOk("modules", "reorderModulesAction", keys),
    onMutate: async (keys) => {
      await client.cancelQueries({ queryKey: CARDS_KEY });
      client.setQueryData<{ cards: Card[] }>(
        CARDS_KEY,
        (data) =>
          data && {
            cards: [...data.cards].sort(
              (a, b) => keys.indexOf(a.key) - keys.indexOf(b.key),
            ),
          },
      );
    },
    // Échec : retour à l'ordre enregistré.
    onError: () => void client.invalidateQueries({ queryKey: CARDS_KEY }),
  });
}

/** Onglet Modules : les cartes en grand, à réordonner en les maintenant. */
export function ModuleCards() {
  const { data } = useCards();
  const reorder = useReorder();
  const { cards, isPending, failed, refetch } = useCardViews();
  if (isPending)
    return (
      <View className="gap-3">
        <SkeletonCard lines={1} />
        <SkeletonCard lines={1} />
      </View>
    );
  if (failed) return <LoadError onRetry={() => void refetch()} />;
  if (cards.length === 0) return null;
  const keys = cards.map((card) => card.key);
  const save = (next: string[]) => {
    // Une carte non affichée (chargement raté) garde une place, en fin de liste.
    const hidden = (data?.cards ?? [])
      .map((card) => card.key)
      .filter((key) => !next.includes(key));
    reorder.mutate([...(next as ModuleKey[]), ...hidden]);
  };
  const move = (key: ModuleKey, by: -1 | 1) => {
    const from = keys.indexOf(key);
    const to = from + by;
    if (to < 0 || to >= keys.length) return;
    const next = keys.filter((k) => k !== key);
    next.splice(to, 0, key);
    save(next);
  };
  return (
    <SortableList
      ids={keys}
      gap={GAP}
      onReorder={save}
      render={(id) => {
        const card = cards.find((c) => c.key === id);
        return card ? (
          <ModuleCard
            moduleKey={card.key}
            view={card.view}
            onMove={(by) => move(card.key, by)}
          />
        ) : null;
      }}
    />
  );
}

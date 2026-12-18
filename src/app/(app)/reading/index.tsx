import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useReadingT } from "@/i18n/reading-messages";
import { AddBookSheet } from "@/modules/reading/add-book-sheet";
import {
  fmt,
  readingAction,
  useReading,
  useReadingMutation,
  type LibraryEntry,
  type Recommendation,
} from "@/modules/reading/model";
import {
  AmbientCover,
  BookCover,
  MEDIA_GLASS,
  MediaPill,
} from "@/modules/reading/parts";
import { LiquidTube } from "@/modules/routines/liquid-parts";
import { RecoSheet, type RecoAnswer } from "@/modules/reading/reco-sheet";
import { useTheme } from "@/theme/theme";
import { ChipGroup } from "@/ui/chips";
import { BubbleIcon } from "@/ui/bubble-icon";
import { ArrowRightIcon, BookIcon, PlusIcon, SearchIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";

/** Blob vivant (forme organique figée). */
const BLOB = {
  borderTopLeftRadius: 24,
  borderTopRightRadius: 19,
  borderBottomRightRadius: 23,
  borderBottomLeftRadius: 20,
} as const;

const openBook = (id: string) => router.push(`/reading/${id}` as Href);

/** Lecture : livres en cours, recos, bibliothèque ; ajout par recherche. */
export default function ReadingScreen() {
  const t = useReadingT();
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useReading();
  const [adding, setAdding] = useState(false);

  const library = data?.library ?? [];
  const reading = library.filter((e) => e.status === "READING");

  return (
    <Page
      title={t.title}
      backLabel={t.detail.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {/* Recherche toujours visible : ouvre la feuille d'ajout (catalogue). */}
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={t.add.title}
        onPress={() => setAdding(true)}
        className="h-16 flex-row items-center gap-3 rounded-full border border-fg/12 bg-surface/70 pl-2.5 pr-2 active:opacity-80"
      >
        <View
          className="size-11 items-center justify-center bg-accent/15"
          style={BLOB}
        >
          <SearchIcon size={20} color={colors.accent} />
        </View>
        <Text className="flex-1 text-base text-muted" numberOfLines={1}>
          {t.add.trigger}
        </Text>
        <View
          className="size-11 items-center justify-center bg-accent"
          style={BLOB}
        >
          <PlusIcon size={18} color={colors.onAccent} strokeWidth={2.4} />
        </View>
      </Pressable>
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <Skeleton width="40%" height={20} />
          <View className="flex-row gap-3">
            <Skeleton width={140} height={210} radius={16} />
            <Skeleton width={140} height={210} radius={16} />
          </View>
        </>
      ) : isError || !data ? (
        <Text className="text-base text-muted">{t.errors.generic}</Text>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-12">
          <Section
            title={t.current}
            aside={
              reading.length > 1 ? (
                <Text className="text-sm text-muted">{reading.length}</Text>
              ) : null
            }
          >
            {reading.length === 0 ? (
              <View className="flex-row items-center gap-4 rounded-4xl border border-fg/12 p-5">
                <BubbleIcon tone="read" icon={BookIcon} size={52} />
                <View className="flex-1 gap-1">
                  <Text className="font-display text-lg text-fg">
                    {t.noCurrentTitle}
                  </Text>
                  <Text className="text-sm text-soft">{t.noCurrentBody}</Text>
                </View>
              </View>
            ) : (
              reading.map((entry) => (
                <CurrentBook key={entry.userBookId} entry={entry} />
              ))
            )}
          </Section>

          <Recos recos={data.recos} />

          <Library entries={library.filter((e) => e.status !== "READING")} />
        </Animated.View>
      )}

      <AddBookSheet open={adding} onClose={() => setAdding(false)} />
    </Page>
  );
}

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text
          accessibilityRole="header"
          className="font-display text-xl text-fg"
        >
          {title}
        </Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

/**
 * Livre en cours, en grande carte : la couverture floutée en fond, la couverture nette devant,
 * le titre, puis un panneau de verre avec le tube liquide et les soirs restants.
 */
function CurrentBook({ entry }: { entry: LibraryEntry }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const hint =
    entry.eveningsLeft !== null
      ? fmt(t.eveningsLeft, { count: entry.eveningsLeft })
      : entry.progressPages !== null && entry.pageCount
        ? fmt(t.pageOf, { page: entry.progressPages, total: entry.pageCount })
        : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={entry.title}
      onPress={() => openBook(entry.id)}
      className="min-h-[384px] overflow-hidden rounded-4xl p-5 active:opacity-90"
    >
      <AmbientCover uri={entry.coverUrl} />
      <View className="flex-row items-center justify-between gap-3">
        <MediaPill label={t.statuses.READING} dot />
        <View
          className="size-10 items-center justify-center rounded-full"
          style={MEDIA_GLASS}
        >
          <ArrowRightIcon size={16} color="#ffffff" />
        </View>
      </View>
      <View className="mt-auto flex-row items-end gap-5 pt-6">
        <View style={{ transform: [{ rotate: "-3deg" }] }}>
          <BookCover uri={entry.coverUrl} width={112} title={entry.title} />
        </View>
        <View className="flex-1 gap-1 pb-1">
          <Text
            className="font-display text-2xl leading-7 tracking-tight text-white"
            numberOfLines={3}
          >
            {entry.title}
          </Text>
          {entry.author ? (
            <Text className="text-sm text-white/75" numberOfLines={1}>
              {entry.author}
            </Text>
          ) : null}
        </View>
      </View>
      <View className="mt-5 gap-3 rounded-3xl p-4" style={MEDIA_GLASS}>
        <LiquidTube
          percent={entry.progress}
          color={entry.coverColor ?? colors.read}
          label={fmt(t.progressLabel, { title: entry.title })}
        />
        <View className="flex-row flex-wrap items-baseline justify-between gap-2">
          <Text className="font-display text-xl text-white">
            {fmt(t.progress, { percent: entry.progress })}
          </Text>
          {hint ? (
            <Text className="text-sm text-white/80" numberOfLines={1}>
              {hint}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/** « Pour toi » : couvertures en rangée ; moins de 3 recos à l'ouverture → nouveau lot automatique. */
const RECO_WIDTH = 224;

function Recos({ recos }: { recos: Recommendation[] }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const [hidden, setHidden] = useState<string[]>([]);
  const [opened, setOpened] = useState<Recommendation | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useReadingMutation((action: string) => readingAction(action));
  const answer = useReadingMutation(
    ({ reco, action }: { reco: Recommendation; action: RecoAnswer }) =>
      readingAction("answerRecommendation", { recoId: reco.id, action }),
  );
  const autoStarted = useRef(false);

  function run(action: "ensureRecommendations" | "refreshRecommendations") {
    setFailed(false);
    load.mutate(action, { onError: () => setFailed(true) });
  }

  // Une seule fois : un lot de recos coûte un appel IA.
  useEffect(() => {
    if (recos.length < 3 && !autoStarted.current) {
      autoStarted.current = true;
      run("ensureRecommendations");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function respond(reco: Recommendation, action: RecoAnswer) {
    setOpened(null);
    setHidden((h) => [...h, reco.id]);
    answer.mutate({ reco, action });
  }

  const visible = recos.filter((r) => !hidden.includes(r.id));
  const loading = load.isPending;

  return (
    <Section
      title={t.recos.title}
      aside={
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          hitSlop={8}
          onPress={() => run("refreshRecommendations")}
        >
          <Text
            className="text-sm font-medium"
            style={{ color: colors.muted, opacity: loading ? 0.5 : 1 }}
          >
            {loading ? t.recos.refreshing : t.recos.refresh}
          </Text>
        </Pressable>
      }
    >
      {failed ? (
        <Text className="rounded-2xl bg-danger/12 px-4 py-3 text-sm text-danger">
          {t.recos.failed}
        </Text>
      ) : null}
      {visible.length === 0 ? (
        <View className="flex-row items-center gap-4 rounded-4xl border border-fg/12 p-5">
          <BubbleIcon tone="read" icon={BookIcon} size={52} lively={loading} />
          <Text className="flex-1 text-base text-soft">
            {loading ? t.recos.loading : t.recos.empty}
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-5"
          // Style direct : sur Android, l'écart de `contentContainerClassName` n'est pas appliqué ici.
          contentContainerStyle={{ gap: 16, paddingHorizontal: 20 }}
        >
          {visible.map((reco, index) => (
            <Animated.View
              key={reco.id}
              entering={FadeInDown.delay(index * 60).duration(300)}
              // Largeur fixe en style direct : la carte doit faire exactement sa place.
              style={{ width: RECO_WIDTH, gap: 12 }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={reco.book.title}
                onPress={() => setOpened(reco)}
                className="h-[368px] overflow-hidden rounded-[28px] p-4 active:opacity-90"
              >
                <AmbientCover
                  uri={reco.book.coverUrl}
                  scrim={[0.1, 0.2, 0.8]}
                />
                <View className="flex-row items-start justify-between gap-2">
                  <MediaPill label={t.recos.short[reco.category]} />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={fmt(t.recos.addTitle, {
                      title: reco.book.title,
                    })}
                    hitSlop={6}
                    onPress={() => respond(reco, "add")}
                    className="-mr-1 -mt-1 size-10 items-center justify-center rounded-full bg-accent active:opacity-80"
                  >
                    <PlusIcon
                      size={18}
                      color={colors.onAccent}
                      strokeWidth={2.4}
                    />
                  </Pressable>
                </View>
                <View className="mt-3 items-center">
                  <BookCover
                    uri={reco.book.coverUrl}
                    width={144}
                    title={reco.book.title}
                  />
                </View>
                <View className="mt-auto gap-0.5 pt-3">
                  <Text
                    className="font-display text-lg leading-6 tracking-tight text-white"
                    numberOfLines={2}
                  >
                    {reco.book.title}
                  </Text>
                  {reco.book.author ? (
                    <Text className="text-xs text-white/75" numberOfLines={1}>
                      {reco.book.author}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
              <Text
                className="px-1 text-sm leading-5 text-soft"
                numberOfLines={2}
              >
                {reco.reason}
              </Text>
            </Animated.View>
          ))}
        </ScrollView>
      )}
      <RecoSheet
        reco={opened}
        onClose={() => setOpened(null)}
        onAnswer={respond}
      />
    </Section>
  );
}

const TABS = ["TO_READ", "READ", "ABANDONED"] as const;
type Tab = (typeof TABS)[number];

/** Bibliothèque : À lire / Lus / Abandonnés, en grille de couvertures. */
function Library({ entries }: { entries: LibraryEntry[] }) {
  const t = useReadingT();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>("TO_READ");
  const list = entries.filter((e) => e.status === tab);
  // 3 colonnes dans la largeur de la page (marges 20, espaces 16).
  const cover = Math.floor((width - 40 - 32) / 3);

  return (
    <Section
      title={t.library.title}
      aside={
        <Text className="text-sm text-muted">
          {fmt(t.library.total, { count: entries.length })}
        </Text>
      }
    >
      <ChipGroup
        options={TABS.map((key) => ({
          value: key,
          label: fmt(t.library.tabLabel, {
            label: t.library.tabs[key],
            count: entries.filter((e) => e.status === key).length,
          }),
        }))}
        value={[tab]}
        linked
        onChange={(next) => {
          const picked = TABS.find((k) => k === next[0]);
          if (picked) setTab(picked);
        }}
      />
      {list.length === 0 ? (
        <View className="flex-row items-center gap-4 rounded-4xl border border-fg/12 p-5">
          <BubbleIcon tone="read" icon={BookIcon} size={52} />
          <Text className="flex-1 text-base text-soft">
            {t.library.empty[tab]}
          </Text>
        </View>
      ) : (
        <View key={tab} className="flex-row flex-wrap gap-x-4 gap-y-6">
          {list.map((entry, index) => (
            <Animated.View
              key={entry.userBookId}
              entering={FadeInDown.duration(260).delay(Math.min(index, 8) * 40)}
              style={{ width: cover }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={entry.title}
                onPress={() => openBook(entry.id)}
                className="gap-2.5"
              >
                <View>
                  <BookCover
                    uri={entry.coverUrl}
                    width={cover}
                    title={entry.title}
                  />
                  {entry.rating ? (
                    <View
                      className="absolute bottom-2 left-2 h-6 flex-row items-center gap-1 rounded-full px-2"
                      style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
                    >
                      <Text className="text-xs font-semibold text-white">
                        {`★ ${entry.rating}`}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View className="gap-0.5">
                  <Text
                    className="text-sm font-semibold leading-5 text-fg"
                    numberOfLines={2}
                  >
                    {entry.title}
                  </Text>
                  {entry.author ? (
                    <Text className="text-xs text-muted" numberOfLines={1}>
                      {entry.author}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      )}
    </Section>
  );
}

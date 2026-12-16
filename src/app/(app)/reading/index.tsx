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
import { BookCover, ProgressBar } from "@/modules/reading/parts";
import { RecoSheet, type RecoAnswer } from "@/modules/reading/reco-sheet";
import { useTheme } from "@/theme/theme";
import { Pill } from "@/ui/check-row";
import { ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { SearchIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";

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
        className="h-14 flex-row items-center gap-3 rounded-full border border-fg/12 bg-surface px-5"
      >
        <SearchIcon size={20} color={colors.muted} />
        <Text className="flex-1 text-base text-muted">{t.add.placeholder}</Text>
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
        <Animated.View entering={FadeInDown.duration(300)} className="gap-8">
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
                <Entity size="sm" />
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

/** Livre en cours : couverture, titre, progression et soirs restants. */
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
      className="flex-row gap-4 rounded-4xl border border-fg/12 p-4"
    >
      <BookCover uri={entry.coverUrl} width={72} />
      <View className="flex-1 justify-between gap-3 py-1">
        <View className="gap-0.5">
          <Text
            className="font-display text-lg leading-6 text-fg"
            numberOfLines={2}
          >
            {entry.title}
          </Text>
          {entry.author ? (
            <Text className="text-sm text-muted" numberOfLines={1}>
              {entry.author}
            </Text>
          ) : null}
        </View>
        <View className="gap-2">
          <ProgressBar percent={entry.progress} />
          <View className="flex-row items-baseline justify-between gap-2">
            <Text
              className="font-display text-base"
              style={{ color: colors.read }}
            >
              {fmt(t.progress, { percent: entry.progress })}
            </Text>
            {hint ? (
              <Text className="text-xs text-muted" numberOfLines={1}>
                {hint}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** « Pour toi » : couvertures en rangée ; moins de 3 recos à l'ouverture → nouveau lot automatique. */
const COVER = 136;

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
            style={{ color: loading ? colors.muted : colors.read }}
          >
            {loading ? t.recos.refreshing : t.recos.refresh}
          </Text>
        </Pressable>
      }
    >
      {failed ? (
        <Text className="text-sm text-danger">{t.recos.failed}</Text>
      ) : null}
      {visible.length === 0 ? (
        <View className="flex-row items-center gap-4 rounded-4xl border border-fg/12 p-5">
          <Entity size="sm" lively={loading} />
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
          {visible.map((reco) => (
            <Pressable
              key={reco.id}
              accessibilityRole="button"
              accessibilityLabel={reco.book.title}
              onPress={() => setOpened(reco)}
              // Largeur fixe en style direct : la colonne doit faire exactement la couverture.
              style={{ width: COVER, gap: 8 }}
            >
              <BookCover uri={reco.book.coverUrl} width={COVER} />
              <Pill label={t.recos.short[reco.category]} />
              <Text
                className="text-sm font-semibold leading-5 text-fg"
                numberOfLines={2}
              >
                {reco.book.title}
              </Text>
            </Pressable>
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
        <Text className="text-base text-muted">{t.library.empty[tab]}</Text>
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
                className="gap-2"
              >
                <BookCover uri={entry.coverUrl} width={cover} />
                <Text
                  className="text-sm font-semibold leading-5 text-fg"
                  numberOfLines={2}
                >
                  {entry.title}
                </Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      )}
    </Section>
  );
}

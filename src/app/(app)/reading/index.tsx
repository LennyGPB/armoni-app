import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useReadingT } from "@/i18n/reading-messages";
import { useReadingOwnT } from "@/i18n/reading-own-messages";
import { PageSheet } from "@/modules/reading/page-picker";
import { AddBookSheet } from "@/modules/reading/add-book-sheet";
import {
  fmt,
  readingAction,
  useReading,
  useReadingMutation,
  useStartReading,
  type LibraryEntry,
  type Recommendation,
} from "@/modules/reading/model";
import { AmbientCover, BookCover, MEDIA_GLASS } from "@/modules/reading/parts";
import { LiquidTube, TonePill } from "@/modules/routines/liquid-parts";
import { RecoSheet, type RecoAnswer } from "@/modules/reading/reco-sheet";
import { useTheme } from "@/theme/theme";
import { ChipGroup } from "@/ui/chips";
import { CardSlider } from "@/ui/card-slider";
import { Hero } from "@/ui/hero";
import { LiquidButton } from "@/ui/liquid-button";
import { ToneBlock } from "@/ui/tone-block";
import { WeekThread } from "@/ui/week-thread";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { BookIcon, PlusIcon, SearchIcon } from "@/ui/icons";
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

/** Lecture : le livre en cours (ou à commencer), la semaine, recos, étagères ; le bouton du bas commence le livre, puis note où on en est. */
export default function ReadingScreen() {
  const t = useReadingT();
  const own = useReadingOwnT();
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useReading();
  const [adding, setAdding] = useState(false);

  const start = useStartReading();
  const [logging, setLogging] = useState<LibraryEntry | null>(null);

  const library = data?.library ?? [];
  const reading = library.filter((e) => e.status === "READING");
  // Rien en cours : les prochains de la liste, prêts à commencer.
  const started = reading.length > 0;
  const shelf = started
    ? reading
    : library.filter((e) => e.status === "TO_READ").slice(0, 3);
  const [index, setIndex] = useState(0);
  const shown = shelf[Math.min(index, shelf.length - 1)];

  return (
    <Page
      title={t.title}
      backLabel={t.detail.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={
        shown ? (
          <View className="gap-3">
            {start.isError ? (
              <Text className="text-center text-sm text-danger">
                {t.errors.generic}
              </Text>
            ) : null}
            <LiquidButton
              label={started ? own.log : own.start}
              // Jusqu'à ce que la page montre le livre « En cours ».
              loading={start.isPending || (start.isSuccess && isRefetching)}
              onPress={() => {
                if (started) return setLogging(shown);
                // Le livre passe « En cours » : la page se met à jour sur place.
                start.mutate(
                  { bookId: shown.id, again: false },
                  { onSuccess: () => setIndex(0) },
                );
              }}
            />
          </View>
        ) : null
      }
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
        <Animated.View entering={FadeInDown.duration(300)} className="gap-9">
          {shown ? (
            <Section title={started ? t.current : own.toStart}>
              <CardSlider
                key={started ? "reading" : "next"}
                items={shelf}
                keyOf={(entry) => entry.userBookId}
                render={(entry) => <CurrentBook entry={entry} />}
                onIndex={setIndex}
              />
            </Section>
          ) : (
            <Hero
              tone="read"
              icon={BookIcon}
              title={t.noCurrentTitle}
              body={t.noCurrentBody}
            />
          )}

          {data.week ? <Week days={data.week} /> : null}

          <Recos recos={data.recos} />

          <Library entries={library.filter((e) => e.status !== "READING")} />
        </Animated.View>
      )}

      {logging ? (
        <PageSheet
          bookId={logging.id}
          current={logging.progressPages ?? 0}
          total={logging.pageCount}
          onClose={() => setLogging(null)}
          // Livre terminé : sa fiche, pour lui donner une note.
          onFinished={() => openBook(logging.id)}
        />
      ) : null}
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

/** Les 7 derniers jours : le liquide relie les jours où on a lu. */
function Week({ days }: { days: { day: string; read: boolean }[] }) {
  const own = useReadingOwnT();
  const { colors } = useTheme();
  const name = (day: string, weekday: "long" | "narrow") =>
    new Intl.DateTimeFormat(deviceLocale, { weekday, timeZone: "UTC" }).format(
      new Date(`${day}T12:00:00Z`),
    );
  const last = days.length - 1;
  return (
    <ToneBlock
      tone="read"
      icon={BookIcon}
      title={own.week}
      aside={
        <TonePill
          label={fmt(own.days, { count: days.filter((d) => d.read).length })}
          color={colors.read}
        />
      }
    >
      <WeekThread
        color={colors.read}
        days={days.map(({ day, read }, i) => ({
          key: day,
          letter: name(day, "narrow"),
          accessibilityLabel: fmt(read ? own.dayRead : own.dayNone, {
            day: name(day, "long"),
          }),
          state: read ? "done" : i === last ? "next" : "rest",
          today: i === last,
        }))}
      />
    </ToneBlock>
  );
}

/** Un livre de l'étagère du haut : couverture floutée en fond, la nette devant, où on en est. */
function CurrentBook({ entry }: { entry: LibraryEntry }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const reading = entry.status === "READING";
  const hint =
    entry.progressPages !== null && entry.pageCount
      ? fmt(t.pageOf, { page: entry.progressPages, total: entry.pageCount })
      : fmt(t.progress, { percent: entry.progress });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={entry.title}
      onPress={() => openBook(entry.id)}
      className="grow justify-center gap-5 overflow-hidden rounded-4xl p-5 active:opacity-90"
    >
      <AmbientCover uri={entry.coverUrl} scrim={[0.3, 0.4, 0.75]} />
      <View className="flex-row items-center gap-5">
        <View style={{ transform: [{ rotate: "-3deg" }] }}>
          <BookCover uri={entry.coverUrl} width={112} title={entry.title} />
        </View>
        <View className="flex-1 gap-1">
          <Text
            className="font-display text-2xl leading-[30px] tracking-tight text-white"
            numberOfLines={3}
            adjustsFontSizeToFit
          >
            {entry.title}
          </Text>
          {entry.author ? (
            <Text className="text-sm text-white/75" numberOfLines={1}>
              {entry.author}
            </Text>
          ) : null}
          {!reading && entry.pageCount ? (
            <Text className="text-sm text-white/75">
              {fmt(t.detail.pages, { count: entry.pageCount })}
            </Text>
          ) : null}
        </View>
      </View>
      {reading ? (
        <View className="gap-3 rounded-3xl p-4" style={MEDIA_GLASS}>
          <LiquidTube
            percent={entry.progress}
            color={entry.coverColor ?? colors.read}
            label={fmt(t.progressLabel, { title: entry.title })}
          />
          <View className="flex-row items-baseline justify-between gap-2">
            <Text className="font-display text-lg text-white">{hint}</Text>
            {entry.eveningsLeft !== null ? (
              <Text className="text-sm text-white/80" numberOfLines={1}>
                {fmt(t.eveningsLeft, { count: entry.eveningsLeft })}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

/** « Pour toi » : un livre par carte, avec sa raison ; moins de 3 recos à l'ouverture → nouveau lot automatique. */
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
        <CardSlider
          key={visible[0].id}
          items={visible}
          keyOf={(reco) => reco.id}
          onIndex={() => {}}
          render={(reco) => (
            <RecoCard
              reco={reco}
              onOpen={() => setOpened(reco)}
              onAdd={() => respond(reco, "add")}
            />
          )}
        />
      )}
      <RecoSheet
        reco={opened}
        onClose={() => setOpened(null)}
        onAnswer={respond}
      />
    </Section>
  );
}

function RecoCard({
  reco,
  onOpen,
  onAdd,
}: {
  reco: Recommendation;
  onOpen: () => void;
  onAdd: () => void;
}) {
  const t = useReadingT();
  const { colors } = useTheme();
  return (
    <View className="grow rounded-4xl border border-fg/12 p-4">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={reco.book.title}
        onPress={onOpen}
        className="flex-row gap-4 active:opacity-70"
      >
        <BookCover
          uri={reco.book.coverUrl}
          width={104}
          title={reco.book.title}
        />
        <View className="flex-1 gap-1">
          <Text className="pb-1 pr-11 text-xs font-semibold text-accent">
            {t.recos.short[reco.category]}
          </Text>
          <Text
            className="pr-8 font-display text-lg leading-6 tracking-tight text-fg"
            numberOfLines={2}
          >
            {reco.book.title}
          </Text>
          {reco.book.author ? (
            <Text className="text-xs text-muted" numberOfLines={1}>
              {reco.book.author}
            </Text>
          ) : null}
          <Text className="pt-1 text-sm leading-5 text-soft" numberOfLines={3}>
            {reco.reason}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={fmt(t.recos.addTitle, { title: reco.book.title })}
        hitSlop={8}
        onPress={onAdd}
        className="absolute right-3 top-3 size-10 items-center justify-center bg-accent active:opacity-80"
        style={BLOB}
      >
        <PlusIcon size={17} color={colors.onAccent} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const TABS = ["TO_READ", "READ", "ABANDONED"] as const;
type Tab = (typeof TABS)[number];

/** Bibliothèque : À lire / Lus / Abandonnés ; les livres posés trois par trois sur une étagère. */
function Library({ entries }: { entries: LibraryEntry[] }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>("TO_READ");
  const list = entries.filter((e) => e.status === tab);
  // 3 colonnes dans la largeur de la page (marges 20, espaces 16).
  const cover = Math.floor((width - 40 - 32) / 3);
  const rows = Array.from({ length: Math.ceil(list.length / 3) }, (_, i) =>
    list.slice(i * 3, i * 3 + 3),
  );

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
        <Animated.View
          key={tab}
          entering={FadeInDown.duration(260)}
          className="gap-6"
        >
          {rows.map((row) => (
            <View key={row[0].userBookId}>
              <View className="flex-row items-end gap-4">
                {row.map((entry) => (
                  <Pressable
                    key={entry.userBookId}
                    accessibilityRole="button"
                    accessibilityLabel={entry.title}
                    onPress={() => openBook(entry.id)}
                    className="active:opacity-80"
                  >
                    <BookCover
                      uri={entry.coverUrl}
                      width={cover}
                      title={entry.title}
                    />
                    {entry.rating ? (
                      <View
                        className="absolute bottom-2 left-2 h-6 justify-center rounded-full px-2"
                        style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                      >
                        <Text className="text-xs font-semibold text-white">
                          {`★ ${entry.rating}`}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                ))}
              </View>
              {/* L'étagère. */}
              <View
                className="-mx-2 h-2.5 rounded-full"
                style={{ backgroundColor: mix(colors.bg, colors.read, 0.4) }}
              />
              <View className="flex-row gap-4 pt-2.5">
                {row.map((entry) => (
                  <View key={entry.userBookId} style={{ width: cover }}>
                    <Text
                      className="text-sm font-medium leading-5 text-fg"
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
                ))}
              </View>
            </View>
          ))}
        </Animated.View>
      )}
    </Section>
  );
}

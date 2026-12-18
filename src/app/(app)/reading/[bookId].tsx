import { useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useReadingT } from "@/i18n/reading-messages";
import {
  fmt,
  formatDate,
  NOTE_KIND_LABELS,
  NOTE_KINDS,
  plainText,
  READING_STATUSES,
  readingAction,
  useBook,
  useReadingMutation,
  type BookNote,
  type BookPage,
  type NoteKind,
  type ReadingStatus,
} from "@/modules/reading/model";
import { BookCover, RatingStars } from "@/modules/reading/parts";
import {
  FieldBox,
  LinkedBlocks,
  LiquidTube,
} from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { BookIcon, CheckIcon, CloseIcon, ListIcon, PlusIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Fiche d'un livre : progression, statut, note, résumé, notes et citations, sessions. */
export default function BookScreen() {
  const t = useReadingT();
  const { colors } = useTheme();
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { data, isPending, isError, refetch, isRefetching } = useBook(bookId);
  const [statusOpen, setStatusOpen] = useState(false);
  const status = useReadingMutation((next: ReadingStatus) =>
    readingAction("setReadingStatus", { bookId, status: next }),
  );
  const rate = useReadingMutation((rating: number | null) =>
    readingAction("setRating", { bookId, rating }),
  );
  const addToList = useReadingMutation(() =>
    readingAction("addBook", {
      title: data?.book.title ?? "",
      author: data?.book.authors[0] ?? null,
      status: "TO_READ",
    }),
  );

  const userBook = data?.userBook ?? null;

  return (
    <Page
      backLabel={t.detail.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      aside={
        userBook ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={fmt(t.detail.changeStatus, {
              status: t.statuses[userBook.status],
            })}
            onPress={() => setStatusOpen(true)}
            className={`h-10 flex-row items-center gap-2 rounded-full border border-fg/12 px-4 ${status.isPending ? "opacity-50" : ""}`}
          >
            <View
              className="size-2 rounded-full"
              style={{ backgroundColor: colors.read }}
            />
            <Text className="text-sm font-medium text-fg">
              {t.statuses[userBook.status]}
            </Text>
          </Pressable>
        ) : null
      }
      footer={
        data && !userBook ? (
          <Button
            label={t.detail.addToList}
            loading={addToList.isPending}
            onPress={() => addToList.mutate(undefined)}
            icon={<PlusIcon size={18} color={colors.onAccent} />}
          />
        ) : null
      }
    >
      {isPending ? (
        <>
          <View className="flex-row items-end gap-5">
            <Skeleton width={110} height={165} radius={10} />
            <View className="flex-1 gap-2">
              <Skeleton width="90%" height={24} />
              <Skeleton width="50%" height={14} />
            </View>
          </View>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={3} />
        </>
      ) : isError || !data ? (
        <Text className="text-base text-muted">{t.errors.generic}</Text>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-8">
          {/* Ambiance : la couverture floutée derrière le haut de la fiche, fondue dans le fond. */}
          {data.book.coverUrl ? (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: -20,
                right: -20,
                top: -24,
                height: 520,
                overflow: "hidden",
              }}
            >
              <Image
                source={{ uri: data.book.coverUrl }}
                style={{
                  position: "absolute",
                  left: -40,
                  right: -40,
                  top: -40,
                  bottom: -40,
                  opacity: 0.7,
                }}
                contentFit="cover"
                blurRadius={40}
                accessibilityIgnoresInvertColors
              />
              <LinearGradient
                colors={[
                  colors.bg,
                  `${colors.bg}80`,
                  `${colors.bg}80`,
                  colors.bg,
                ]}
                locations={[0, 0.2, 0.55, 1]}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                }}
              />
            </View>
          ) : null}
          <Header
            data={data}
            rating={
              userBook ? (
                <RatingStars
                  rating={userBook.rating}
                  disabled={rate.isPending}
                  label={(count) => fmt(t.detail.rateLabel, { count })}
                  onRate={(rating) => rate.mutate(rating)}
                />
              ) : null
            }
          />
          <LinkedBlocks>
            {userBook ? (
              <ProgressBlock
                key={userBook.progressPages ?? -1}
                bookId={bookId}
                data={data}
              />
            ) : null}
            {data.book.description ? (
              <About text={plainText(data.book.description)} />
            ) : null}
            <Notes bookId={bookId} notes={data.notes} />
            {data.sessions.length > 0 ? (
              <ToneBlock
                tone="read"
                icon={ListIcon}
                title={t.detail.sessions}
                aside={
                  <Text className="text-sm text-muted">
                    {data.sessions.length}
                  </Text>
                }
              >
                <View>
                  {data.sessions.map((session, i) => (
                    <View
                      key={session.id}
                      className={`flex-row items-center justify-between gap-3 py-3 ${i > 0 ? "border-t border-fg/8" : ""}`}
                    >
                      <Text className="text-sm capitalize text-fg">
                        {formatDate(session.date)}
                      </Text>
                      <Text className="text-sm text-muted">
                        {session.pages
                          ? fmt(t.detail.sessionPages, { count: session.pages })
                          : t.detail.sessionNoPages}
                      </Text>
                    </View>
                  ))}
                </View>
              </ToneBlock>
            ) : null}
          </LinkedBlocks>
        </Animated.View>
      )}

      {userBook ? (
        <GlassSheet open={statusOpen} onClose={() => setStatusOpen(false)}>
          <Text className="font-display text-2xl text-fg">
            {t.detail.status}
          </Text>
          <View>
            {READING_STATUSES.map((value) => {
              const checked = value === userBook.status;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked }}
                  onPress={() => {
                    setStatusOpen(false);
                    if (!checked) status.mutate(value);
                  }}
                  className="h-12 flex-row items-center gap-3"
                >
                  <Text
                    className={`flex-1 text-base ${checked ? "font-semibold text-fg" : "text-soft"}`}
                  >
                    {t.statuses[value]}
                  </Text>
                  {checked ? (
                    <CheckIcon
                      size={18}
                      color={colors.read}
                      strokeWidth={2.5}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </GlassSheet>
      ) : null}
    </Page>
  );
}

function Header({ data, rating }: { data: BookPage; rating: ReactNode }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const { book, community } = data;
  const meta = [
    book.publishedYear ? String(book.publishedYear) : null,
    book.pageCount ? fmt(t.detail.pages, { count: book.pageCount }) : null,
  ].filter((part): part is string => part !== null);
  return (
    <View className="flex-row items-end gap-5">
      <BookCover uri={book.coverUrl} width={128} title={book.title} />
      <View className="flex-1 gap-2 pb-1">
        {community ? (
          <View className="flex-row items-center gap-1.5 self-start rounded-full border border-fg/12 bg-fg/6 px-3 py-1">
            <Text className="text-sm" style={{ color: colors.read }}>
              ★
            </Text>
            <Text className="font-display text-sm text-fg">
              {new Intl.NumberFormat(deviceLocale, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              }).format(community.average)}
            </Text>
            <Text className="text-sm text-muted">
              {fmt(t.detail.communityCount, { count: community.count })}
            </Text>
          </View>
        ) : null}
        <Text
          accessibilityRole="header"
          className="font-display text-[32px] leading-[34px] tracking-tight text-fg"
        >
          {book.title}
        </Text>
        {book.authors.length > 0 ? (
          <Text className="text-base text-soft">{book.authors.join(", ")}</Text>
        ) : null}
        {meta.length > 0 ? (
          <Text className="text-sm text-muted">{meta.join(" · ")}</Text>
        ) : null}
        {rating}
      </View>
    </View>
  );
}

/** Progression : pourcentage, barre, page atteinte (le bouton n'apparaît que si elle change). */
function ProgressBlock({ bookId, data }: { bookId: string; data: BookPage }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const current = data.userBook?.progressPages ?? null;
  const [page, setPage] = useState(current !== null ? String(current) : "");
  const save = useReadingMutation((value: number) =>
    readingAction("updateProgress", { bookId, page: value, percent: null }),
  );
  const parsed = Number(page);
  const valid =
    page.trim() !== "" &&
    Number.isInteger(parsed) &&
    parsed >= 0 &&
    parsed <= 10000 &&
    parsed !== current;
  const hint = [
    data.book.pageCount
      ? fmt(t.detail.ofPages, { count: data.book.pageCount })
      : null,
    data.eveningsLeft !== null
      ? fmt(t.eveningsLeft, { count: data.eveningsLeft })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <ToneBlock
      tone="read"
      icon={BookIcon}
      title={t.detail.progress}
      aside={
        <Text className="font-display text-xl" style={{ color: colors.read }}>
          {fmt(t.progress, { percent: data.progress })}
        </Text>
      }
    >
      <LiquidTube
        percent={data.progress}
        color={data.coverColor ?? colors.read}
        label={fmt(t.progressLabel, { title: data.book.title })}
      />
      <View className="flex-row items-end gap-3">
        <View className="w-24">
          <FieldBox>
            <BareInput
              accessibilityLabel={t.detail.pageInput}
              placeholder={t.detail.pagePlaceholder}
              keyboardType="number-pad"
              value={page}
              onChangeText={(text) => setPage(text.replace(/\D/g, ""))}
            />
          </FieldBox>
        </View>
        <Text className="mb-3 flex-1 text-sm text-muted" numberOfLines={2}>
          {hint}
        </Text>
      </View>
      {valid ? (
        <Button
          label={t.detail.save}
          loading={save.isPending}
          onPress={() => save.mutate(parsed)}
        />
      ) : null}
    </ToneBlock>
  );
}

function About({ text }: { text: string }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 320;
  return (
    <ToneBlock tone="read" icon={BookIcon} title={t.detail.about}>
      <Text
        className="text-base leading-6 text-soft"
        numberOfLines={expanded || !long ? undefined : 6}
      >
        {text}
      </Text>
      {long ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setExpanded((e) => !e)}
          className="self-start"
        >
          <Text className="text-sm font-medium" style={{ color: colors.read }}>
            {expanded ? t.detail.showLess : t.detail.showMore}
          </Text>
        </Pressable>
      ) : null}
    </ToneBlock>
  );
}

/** Notes et citations : la liste, puis un champ ; le type et le bouton viennent quand on écrit. */
function Notes({ bookId, notes }: { bookId: string; notes: BookNote[] }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const kinds = NOTE_KIND_LABELS[deviceLocale];
  const [kind, setKind] = useState<NoteKind>("QUOTE");
  const [content, setContent] = useState("");
  const add = useReadingMutation(() =>
    readingAction("addBookNote", { bookId, kind, content, page: null }),
  );
  const remove = useReadingMutation((noteId: string) =>
    readingAction("deleteBookNote", noteId),
  );

  return (
    <ToneBlock
      tone="read"
      icon={ListIcon}
      title={t.detail.notes}
      aside={
        notes.length > 0 ? (
          <Text className="text-sm text-muted">{notes.length}</Text>
        ) : null
      }
    >
      {notes
        .filter((note) => !(remove.isPending && remove.variables === note.id))
        .map((note) => (
          <View key={note.id} className="flex-row items-start gap-3 py-2">
            <View className="flex-1 gap-1">
              <Text
                className={
                  note.kind === "QUOTE"
                    ? "font-display text-lg italic leading-6 text-fg"
                    : "text-base text-fg"
                }
              >
                {note.kind === "QUOTE" ? `« ${note.content} »` : note.content}
              </Text>
              <Text className="text-xs text-muted">
                {note.page ? `${t.detail.notePage} ${note.page} · ` : ""}
                {formatDate(note.createdAt, "short")}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.detail.deleteNote}
              hitSlop={8}
              onPress={() => remove.mutate(note.id)}
              className="size-8 items-center justify-center"
            >
              <CloseIcon size={16} color={colors.muted} />
            </Pressable>
          </View>
        ))}
      <BareInput
        accessibilityLabel={t.detail.notePlaceholder}
        placeholder={t.detail.notePlaceholder}
        value={content}
        maxLength={1000}
        multiline
        onChangeText={setContent}
      />
      {content.trim() ? (
        <Animated.View entering={FadeInDown.duration(220)} className="gap-3">
          <ChipGroup
            linked
            options={NOTE_KINDS.map((value) => ({
              value,
              label: kinds[value],
            }))}
            value={[kind]}
            onChange={(next) =>
              setKind(NOTE_KINDS.find((v) => v === next[0]) ?? kind)
            }
          />
          <Button
            label={t.detail.addNote}
            loading={add.isPending}
            onPress={() =>
              add.mutate(undefined, { onSuccess: () => setContent("") })
            }
          />
        </Animated.View>
      ) : null}
    </ToneBlock>
  );
}

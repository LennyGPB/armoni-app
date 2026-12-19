import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useReadingT } from "@/i18n/reading-messages";
import { useReadingOwnT } from "@/i18n/reading-own-messages";
import {
  fmt,
  formatDate,
  plainText,
  READING_STATUSES,
  readingAction,
  useBook,
  useReadingMutation,
  useStartReading,
  type BookNote,
  type BookPage,
  type ReadingStatus,
} from "@/modules/reading/model";
import { NoteSheet } from "@/modules/reading/note-sheet";
import { PageSheet } from "@/modules/reading/page-picker";
import { BookCover, RatingStars } from "@/modules/reading/parts";
import {
  LinkedBlocks,
  LiquidTube,
  TonePill,
} from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { AddRow, RemoveButton } from "@/ui/add-row";
import { ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { BookIcon, ListIcon, PencilIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { Page } from "@/ui/page";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

/**
 * Fiche d'un livre : où on en est, ce qu'on en garde, le résumé, les lectures. Le bouton du bas
 * commence le livre, puis note où on en est.
 */
export default function BookScreen() {
  const t = useReadingT();
  const own = useReadingOwnT();
  const { colors } = useTheme();
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { data, isPending, isError, refetch, isRefetching } = useBook(bookId);
  const [sheet, setSheet] = useState<"status" | "page" | "note" | null>(null);
  const close = () => setSheet(null);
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

  const start = useStartReading();

  const userBook = data?.userBook ?? null;

  return (
    <Page
      backLabel={t.detail.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      ambient={
        data?.book.coverUrl ? <CoverGlow uri={data.book.coverUrl} /> : null
      }
      aside={
        userBook ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={fmt(t.detail.changeStatus, {
              status: t.statuses[userBook.status],
            })}
            onPress={() => setSheet("status")}
            className={`h-10 flex-row items-center gap-2 rounded-full border border-fg/12 bg-bg/60 px-4 active:opacity-70 ${status.isPending ? "opacity-50" : ""}`}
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
        !data ? null : !userBook ? (
          <LiquidButton
            label={t.detail.addToList}
            loading={addToList.isPending}
            onPress={() => addToList.mutate(undefined)}
          />
        ) : (
          <LiquidButton
            label={
              userBook.status === "READ"
                ? own.again
                : userBook.status === "READING"
                  ? own.log
                  : own.start
            }
            loading={start.isPending}
            onPress={() => {
              if (userBook.status === "READING") return setSheet("page");
              // Commencer n'est pas avoir lu : retour à Lecture, le livre y est « En cours ».
              start.mutate(
                { bookId, again: userBook.status === "READ" },
                { onSuccess: () => router.dismissTo("/reading" as Href) },
              );
            }}
          />
        )
      }
    >
      {isPending ? (
        <>
          <View className="items-center gap-4">
            <Skeleton width={148} height={222} radius={14} />
            <Skeleton width="70%" height={28} />
            <Skeleton width="40%" height={14} />
          </View>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={3} />
        </>
      ) : isError || !data ? (
        <Text className="text-base text-muted">{t.errors.generic}</Text>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-8">
          <Header data={data} />
          {userBook && (userBook.status === "READ" || userBook.rating) ? (
            <View className="-mt-4 items-center">
              <RatingStars
                rating={userBook.rating}
                disabled={rate.isPending}
                label={(count) => fmt(t.detail.rateLabel, { count })}
                onRate={(rating) => rate.mutate(rating)}
              />
            </View>
          ) : null}
          <LinkedBlocks>
            {userBook?.status === "READING" ? (
              <ProgressBlock data={data} onEdit={() => setSheet("page")} />
            ) : null}
            <Notes notes={data.notes} onAdd={() => setSheet("note")} />
            {data.book.description ? (
              <About text={plainText(data.book.description)} />
            ) : null}
            {data.sessions.length > 0 ? (
              <ToneBlock
                tone="read"
                icon={ListIcon}
                title={t.detail.sessions}
                aside={
                  <TonePill
                    label={String(data.sessions.length)}
                    color={colors.read}
                  />
                }
              >
                <ThreadList
                  color={colors.read}
                  items={data.sessions.slice(0, 10).map((session) => ({
                    key: session.id,
                    content: (
                      <View className="flex-row items-baseline justify-between gap-3">
                        <Text className="flex-1 text-base capitalize text-fg">
                          {formatDate(session.date)}
                        </Text>
                        <Text className="text-sm text-muted">
                          {session.pages
                            ? fmt(t.detail.sessionPages, {
                                count: session.pages,
                              })
                            : t.detail.sessionNoPages}
                        </Text>
                      </View>
                    ),
                  }))}
                />
              </ToneBlock>
            ) : null}
          </LinkedBlocks>
        </Animated.View>
      )}

      {userBook ? (
        <GlassSheet open={sheet === "status"} onClose={close}>
          <Text className="font-display text-2xl text-fg">
            {t.detail.status}
          </Text>
          <ChipGroup
            options={READING_STATUSES.map((value) => ({
              value,
              label: t.statuses[value],
            }))}
            value={[userBook.status]}
            onChange={(next) => {
              const picked = READING_STATUSES.find((v) => v === next[0]);
              close();
              if (picked && picked !== userBook.status) status.mutate(picked);
            }}
          />
        </GlassSheet>
      ) : null}
      {data && sheet === "page" ? (
        <PageSheet
          bookId={bookId}
          current={data.userBook?.progressPages ?? 0}
          total={data.book.pageCount}
          onClose={close}
        />
      ) : null}
      {sheet === "note" ? <NoteSheet bookId={bookId} onClose={close} /> : null}
    </Page>
  );
}

/**
 * La couverture floutée derrière le haut de la fiche. Fondue avant l'endroit où commence le
 * dégradé du fond : plus bas, son bord se verrait.
 */
function CoverGlow({ uri }: { uri: string }) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height: 300,
        overflow: "hidden",
      }}
    >
      <Image
        source={{ uri }}
        style={{ position: "absolute", inset: 0, opacity: 0.6 }}
        contentFit="cover"
        blurRadius={40}
        accessibilityIgnoresInvertColors
      />
      <LinearGradient
        colors={[`${colors.bg}4d`, `${colors.bg}99`, colors.bg]}
        locations={[0, 0.5, 1]}
        style={{ position: "absolute", inset: 0 }}
      />
    </View>
  );
}

function Header({ data }: { data: BookPage }) {
  const t = useReadingT();
  const { book, community } = data;
  const meta = [
    book.publishedYear ? String(book.publishedYear) : null,
    book.pageCount ? fmt(t.detail.pages, { count: book.pageCount }) : null,
    community
      ? `★ ${new Intl.NumberFormat(deviceLocale, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }).format(community.average)}`
      : null,
  ].filter((part): part is string => part !== null);
  return (
    <View className="items-center gap-5">
      <BookCover uri={book.coverUrl} width={148} title={book.title} />
      <View className="items-center gap-1.5 px-2">
        <Text
          accessibilityRole="header"
          className="text-center font-display text-[30px] leading-[38px] tracking-tight text-fg"
        >
          {book.title}
        </Text>
        {book.authors.length > 0 ? (
          <Text className="text-center text-base text-soft">
            {book.authors.join(", ")}
          </Text>
        ) : null}
        {meta.length > 0 ? (
          <Text className="text-center text-sm text-muted">
            {meta.join(" · ")}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Où on en est ; toucher pour changer sa page. */
function ProgressBlock({
  data,
  onEdit,
}: {
  data: BookPage;
  onEdit: () => void;
}) {
  const t = useReadingT();
  const own = useReadingOwnT();
  const { colors } = useTheme();
  const page = data.userBook?.progressPages ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={own.edit}
      onPress={onEdit}
      className="active:opacity-70"
    >
      <ToneBlock
        tone="read"
        icon={BookIcon}
        title={t.detail.progress}
        aside={<PencilIcon size={18} color={colors.muted} />}
      >
        <View className="flex-row items-baseline justify-between gap-3 pt-1">
          <Text className="font-display text-3xl text-fg">
            {data.book.pageCount
              ? fmt(t.pageOf, { page, total: data.book.pageCount })
              : `${t.detail.notePage} ${page}`}
          </Text>
          {data.eveningsLeft !== null ? (
            <Text className="text-sm text-muted">
              {fmt(t.eveningsLeft, { count: data.eveningsLeft })}
            </Text>
          ) : null}
        </View>
        <View className="py-3">
          <LiquidTube
            percent={data.progress}
            color={colors.read}
            label={fmt(t.progressLabel, { title: data.book.title })}
          />
        </View>
      </ToneBlock>
    </Pressable>
  );
}

function About({ text }: { text: string }) {
  const t = useReadingT();
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 240;
  return (
    <ToneBlock tone="read" icon={BookIcon} title={t.detail.about}>
      <Text
        className="text-base leading-6 text-soft"
        numberOfLines={expanded || !long ? undefined : 4}
      >
        {text}
      </Text>
      {long ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setExpanded((e) => !e)}
          className="self-start py-1"
        >
          <Text className="text-sm font-medium" style={{ color: colors.read }}>
            {expanded ? t.detail.showLess : t.detail.showMore}
          </Text>
        </Pressable>
      ) : null}
    </ToneBlock>
  );
}

/** Ce qu'on garde du livre : phrases (goutte pleine) et idées (contour). */
function Notes({ notes, onAdd }: { notes: BookNote[]; onAdd: () => void }) {
  const t = useReadingT();
  const own = useReadingOwnT();
  const { colors } = useTheme();
  const remove = useReadingMutation((noteId: string) =>
    readingAction("deleteBookNote", noteId),
  );
  return (
    <ToneBlock
      tone="read"
      icon={PencilIcon}
      title={t.detail.notes}
      aside={
        notes.length > 0 ? (
          <TonePill label={String(notes.length)} color={colors.read} />
        ) : null
      }
    >
      {notes.length > 0 ? (
        <ThreadList
          color={colors.read}
          items={notes
            .filter(
              (note) => !(remove.isPending && remove.variables === note.id),
            )
            .map((note) => ({
              key: note.id,
              outline: note.kind === "THOUGHT",
              content: (
                <View className="gap-1">
                  <Text
                    className={
                      note.kind === "QUOTE"
                        ? "font-display text-lg leading-6 text-fg"
                        : "text-base leading-6 text-fg"
                    }
                  >
                    {note.kind === "QUOTE"
                      ? `« ${note.content} »`
                      : note.content}
                  </Text>
                  <Text className="text-xs text-muted">
                    {note.page ? `${t.detail.notePage} ${note.page} · ` : ""}
                    {formatDate(note.createdAt, "short")}
                  </Text>
                </View>
              ),
              aside: (
                <RemoveButton
                  label={t.detail.deleteNote}
                  onPress={() => remove.mutate(note.id)}
                />
              ),
            }))}
        />
      ) : null}
      <AddRow label={own.addNote} onPress={onAdd} />
    </ToneBlock>
  );
}

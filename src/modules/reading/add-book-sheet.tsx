import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useReadingT } from "@/i18n/reading-messages";
import { useTheme } from "@/theme/theme";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { CheckIcon, PlusIcon } from "@/ui/icons";
import { Skeleton } from "@/ui/skeleton";

import {
  fmt,
  readingAction,
  searchCatalog,
  useReadingMutation,
  type CatalogSuggestion,
  type ReadingStatus,
} from "./model";
import { BookCover } from "./parts";

const TARGETS = [
  "TO_READ",
  "READING",
  "READ",
] as const satisfies readonly ReadingStatus[];
type Target = (typeof TARGETS)[number];

/** Recherche dans le catalogue, puis ajout d'un tap (dans « À lire », « En cours » ou « Lu »). */
export function AddBookSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useReadingT();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [target, setTarget] = useState<Target>("TO_READ");
  const [added, setAdded] = useState<string[]>([]);
  const add = useReadingMutation((s: CatalogSuggestion) =>
    readingAction("addBook", {
      title: s.title,
      author: s.author,
      status: target,
    }),
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const results = useQuery({
    queryKey: ["reading-search", debounced],
    queryFn: () => searchCatalog(debounced),
    enabled: open && debounced.length >= 3,
    staleTime: 5 * 60_000,
  });
  const searching =
    query.trim().length >= 3 &&
    (debounced !== query.trim() || results.isFetching);

  function close() {
    onClose();
    setQuery("");
    setDebounced("");
    setAdded([]);
  }

  return (
    <GlassSheet open={open} onClose={close}>
      <Text className="font-display text-2xl text-fg">{t.add.title}</Text>
      <BareInput
        accessibilityLabel={t.add.searchLabel}
        placeholder={t.add.placeholder}
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
      />
      <ChipGroup
        options={TARGETS.map((value) => ({
          value,
          label: t.statuses[value],
        }))}
        value={[target]}
        linked
        onChange={(next) => {
          const picked = TARGETS.find((v) => v === next[0]);
          if (picked) setTarget(picked);
        }}
      />
      <ScrollView
        style={{ maxHeight: 340 }}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-1"
      >
        {searching
          ? [0, 1, 2].map((i) => (
              <View key={i} className="flex-row items-center gap-4 py-2">
                <Skeleton width={40} height={60} radius={8} />
                <View className="flex-1 gap-2">
                  <Skeleton width="80%" height={14} />
                  <Skeleton width="40%" height={12} />
                </View>
              </View>
            ))
          : query.trim().length >= 3
            ? (results.data ?? []).map((s) => (
                <ResultRow
                  key={s.key}
                  suggestion={s}
                  done={added.includes(s.key)}
                  pending={add.isPending && add.variables?.key === s.key}
                  onAdd={() =>
                    add.mutate(s, {
                      onSuccess: () => setAdded((a) => [...a, s.key]),
                    })
                  }
                />
              ))
            : null}
      </ScrollView>
    </GlassSheet>
  );
}

function ResultRow({
  suggestion,
  done,
  pending,
  onAdd,
}: {
  suggestion: CatalogSuggestion;
  done: boolean;
  pending: boolean;
  onAdd: () => void;
}) {
  const t = useReadingT();
  const { colors } = useTheme();
  return (
    <Animated.View entering={FadeInDown.duration(220)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={fmt(done ? t.add.added : t.add.addTitle, {
          title: suggestion.title,
        })}
        disabled={done || pending}
        onPress={onAdd}
        className="flex-row items-center gap-4 py-2"
      >
        <BookCover uri={suggestion.cover} width={40} />
        <View className="flex-1 gap-0.5">
          <Text
            className="font-display text-base leading-5 text-fg"
            numberOfLines={2}
          >
            {suggestion.title}
          </Text>
          {suggestion.author ? (
            <Text className="text-sm text-muted" numberOfLines={1}>
              {suggestion.author}
            </Text>
          ) : null}
        </View>
        <View
          className="size-9 items-center justify-center rounded-full"
          style={{ backgroundColor: done ? colors.read : undefined }}
        >
          {pending ? (
            <ActivityIndicator color={colors.read} />
          ) : done ? (
            <CheckIcon size={16} color="#ffffff" strokeWidth={3} />
          ) : (
            <PlusIcon size={20} color={colors.read} />
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

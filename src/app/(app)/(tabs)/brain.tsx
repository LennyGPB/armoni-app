import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { AskField, HitRow } from "@/brain/parts";
import { HomeBlock, LinkedBlocks } from "@/home/blob";
import { HistoryIcon } from "@/progress/icons";
import {
  BRAIN_KEY,
  fmt,
  suggestionText,
  useBrainPage,
  useInstantSearch,
} from "@/brain/model";
import { useT } from "@/i18n";
import { useBrainT } from "@/i18n/brain-messages";
import { useTheme } from "@/theme/theme";
import { Entity } from "@/ui/entity";
import { ArrowRightIcon, BrainIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";
import { SkeletonCard } from "@/ui/skeleton";

const VISIBLE = 5;

/** « Mon cerveau » : demander à ses données, et retrouver ses conversations. */
export default function BrainTab() {
  const tabs = useT();
  const t = useBrainT().brain;
  const { colors } = useTheme();
  const client = useQueryClient();
  const page = useBrainPage();
  const [draft, setDraft] = useState("");
  const [all, setAll] = useState(false);
  const results = useInstantSearch(draft);
  const remaining = page.data?.remaining ?? 1;

  const ask = (question: string) => {
    const clean = question.trim();
    if (!clean || remaining === 0) return;
    setDraft("");
    router.push({
      pathname: "/brain/[conversationId]",
      params: { conversationId: "new", q: clean },
    });
  };

  const conversations = page.data?.conversations ?? [];
  const memory = page.data?.memory;
  const counts = memory
    ? [
        memory.dumps > 0
          ? fmt(t.memoryCounts.dumps, { count: memory.dumps })
          : null,
        memory.notes > 0
          ? fmt(t.memoryCounts.notes, { count: memory.notes })
          : null,
        memory.quotes > 0
          ? fmt(t.memoryCounts.quotes, { count: memory.quotes })
          : null,
      ].filter((part): part is string => part !== null)
    : [];

  return (
    <Screen
      title={tabs.tabs.brain}
      refreshing={page.isRefetching}
      onRefresh={() =>
        void client.invalidateQueries({ queryKey: BRAIN_KEY, exact: true })
      }
    >
      <Animated.View
        entering={FadeInDown.duration(350)}
        className="items-center gap-3"
      >
        <View className="size-24 items-center justify-center">
          {/* Une goutte pâle derrière l'entité. */}
          <View
            className="absolute size-24 bg-accent/8"
            style={{
              borderTopLeftRadius: 56,
              borderTopRightRadius: 40,
              borderBottomRightRadius: 53,
              borderBottomLeftRadius: 43,
            }}
          />
          <Entity size={64} lively>
            <View>
              <View style={{ position: "absolute", left: 1, top: 2 }}>
                <BrainIcon size={28} color="rgba(0,0,0,0.25)" />
              </View>
              <BrainIcon size={28} color="rgba(255,255,255,0.9)" />
            </View>
          </Entity>
        </View>
        <Text className="text-center font-display text-2xl tracking-tight text-fg">
          {t.askTitle}
        </Text>
      </Animated.View>

      <View className="gap-2">
        <AskField
          value={draft}
          onChange={setDraft}
          onSubmit={() => ask(draft)}
          disabled={remaining === 0}
        />
        {results ? (
          <Animated.View entering={FadeIn} className="-mx-3 pt-2">
            {results.length === 0 ? (
              <Text className="px-3 py-2 text-sm text-muted">
                {t.searchNone}
              </Text>
            ) : (
              <>
                {results.map((hit) => (
                  <HitRow key={hit.id} hit={hit} />
                ))}
                <Text className="px-3 pt-1 text-xs text-muted">
                  {t.searchAsk}
                </Text>
              </>
            )}
          </Animated.View>
        ) : page.data && page.data.suggestions.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-5"
            contentContainerStyle={{
              gap: 8,
              paddingHorizontal: 20,
              paddingTop: 8,
              paddingBottom: 4,
            }}
          >
            {page.data.suggestions.map((s) => {
              const text = suggestionText(t.suggestions, s);
              return (
                <Pressable
                  key={text}
                  accessibilityRole="button"
                  disabled={remaining === 0}
                  onPress={() => ask(text)}
                  className={`rounded-full border border-fg/10 px-4 py-2 active:border-accent/40 ${remaining === 0 ? "opacity-40" : ""}`}
                >
                  <Text className="text-sm text-soft">{text}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
        {page.data && remaining <= 10 ? (
          <Text className="text-[11px] text-muted">
            {fmt(t.quotaLeft, { count: remaining })}
          </Text>
        ) : null}
      </View>

      {page.isPending ? (
        <SkeletonCard lines={3} />
      ) : page.data ? (
        <Animated.View entering={FadeInDown.delay(80).duration(350)}>
          <LinkedBlocks>
            {[
              conversations.length > 0 ? (
                <HomeBlock
                  key="conversations"
                  tone="entity"
                  icon={HistoryIcon}
                  title={t.conversations}
                  aside={
                    <Text className="text-sm text-muted">
                      {conversations.length}
                    </Text>
                  }
                >
                  <View className="-mx-2 pb-1 pt-2">
                    {(all
                      ? conversations
                      : conversations.slice(0, VISIBLE)
                    ).map((c) => (
                      <Pressable
                        key={c.id}
                        accessibilityRole="link"
                        onPress={() =>
                          router.push({
                            pathname: "/brain/[conversationId]",
                            params: { conversationId: c.id },
                          })
                        }
                        className="gap-0.5 rounded-3xl px-2 py-2 active:bg-fg/6"
                      >
                        <Text
                          numberOfLines={1}
                          className="font-medium text-sm text-fg"
                        >
                          {c.title}
                        </Text>
                        <Text className="text-xs text-muted">
                          {relative(c.updatedAt)} ·{" "}
                          {fmt(t.messages, { count: c.messages })}
                        </Text>
                      </Pressable>
                    ))}
                    {conversations.length > VISIBLE ? (
                      <Pressable
                        onPress={() => setAll((v) => !v)}
                        hitSlop={8}
                        className="self-start px-2 py-2"
                      >
                        <Text className="font-medium text-sm text-muted">
                          {all ? t.conversationsLess : t.conversationsAll}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </HomeBlock>
              ) : null,
              <HomeBlock
                key="memory"
                tone="entity"
                icon={BrainIcon}
                title={t.memoryTitle}
              >
                <View className="gap-3 pb-2 pt-3">
                  <Text className="text-sm text-soft">
                    {counts.length > 0 ? counts.join(" · ") : t.memoryEmpty}
                  </Text>
                  {memory && memory.dumps > 0 ? (
                    <Pressable
                      accessibilityRole="link"
                      onPress={() => router.push("/dumps")}
                      hitSlop={8}
                      className="flex-row items-center gap-1.5 self-start active:opacity-70"
                    >
                      <Text className="font-medium text-sm text-muted">
                        {t.memoryOpen}
                      </Text>
                      <ArrowRightIcon size={16} color={colors.muted} />
                    </Pressable>
                  ) : null}
                </View>
              </HomeBlock>,
            ]}
          </LinkedBlocks>
        </Animated.View>
      ) : null}
    </Screen>
  );
}

const relative = (iso: string) => {
  const days = Math.round((Date.parse(iso) - Date.now()) / 86_400_000);
  // `Intl.RelativeTimeFormat` manque dans Hermes (Android) : simple date à la place.
  if (typeof Intl.RelativeTimeFormat !== "function")
    return new Intl.DateTimeFormat(undefined, {
      day: "numeric",
      month: "short",
    }).format(new Date(iso));
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (days !== 0) return rtf.format(days, "day");
  const hours = Math.round((Date.parse(iso) - Date.now()) / 3_600_000);
  return hours !== 0 ? rtf.format(hours, "hour") : rtf.format(0, "minute");
};

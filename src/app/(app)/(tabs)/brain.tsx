import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

import { handOff } from "@/lib/handoff";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { HangingLogo } from "@/brain/hanging-logo";
import { AskField, HitRow } from "@/brain/parts";
import { Suggestions } from "@/brain/suggestions";
import { BRAIN_KEY, fmt, useBrainPage, useInstantSearch } from "@/brain/model";
import { deviceLocale, useT } from "@/i18n";
import { useBrainT } from "@/i18n/brain-messages";
import { useTheme } from "@/theme/theme";
import { ArrowRightIcon } from "@/ui/icons";
import { Screen } from "@/ui/screen";
import { SkeletonCard } from "@/ui/skeleton";

const VISIBLE = 3;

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
      params: { conversationId: "new", q: handOff(clean) },
    });
  };

  const conversations = page.data?.conversations ?? [];
  const memory = page.data?.memory;

  return (
    <Screen
      title={tabs.tabs.brain}
      refreshing={page.isRefetching}
      onRefresh={() =>
        void client.invalidateQueries({ queryKey: BRAIN_KEY, exact: true })
      }
    >
      {/* Il laisse la place aux résultats dès qu'on écrit. */}
      {results ? null : (
        <Animated.View entering={FadeIn.duration(250)} className="items-center">
          <HangingLogo />
        </Animated.View>
      )}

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
        ) : page.data && page.data.suggestions.length > 0 && remaining > 0 ? (
          <View className="pt-3">
            <Suggestions
              items={page.data.suggestions.slice(0, 3)}
              onAsk={ask}
            />
          </View>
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
          <View className="gap-8">
            {conversations.length > 0 ? (
              <View className="gap-2">
                <Text className="font-display text-xl tracking-tight text-fg">
                  {t.conversations}
                </Text>
                {/* Chacune : la bulle de ce qu'on a demandé. */}
                <View className="gap-4 pt-1">
                  {(all ? conversations : conversations.slice(0, VISIBLE)).map(
                    (c) => (
                      <Pressable
                        key={c.id}
                        accessibilityRole="link"
                        accessibilityLabel={c.title}
                        onPress={() =>
                          router.push({
                            pathname: "/brain/[conversationId]",
                            params: { conversationId: c.id },
                          })
                        }
                        className="gap-1.5 active:opacity-70"
                      >
                        <View
                          className="max-w-full self-start bg-accent/12 px-5 py-3.5"
                          style={BUBBLE}
                        >
                          <Text
                            numberOfLines={2}
                            className="font-medium text-base leading-6 text-fg"
                          >
                            {c.title}
                          </Text>
                        </View>
                        <Text className="pl-1 text-sm text-muted">
                          {when(c.updatedAt, t)}
                        </Text>
                      </Pressable>
                    ),
                  )}
                </View>
                {conversations.length > VISIBLE ? (
                  <Pressable
                    onPress={() => setAll((v) => !v)}
                    hitSlop={8}
                    className="self-start py-2"
                  >
                    <Text className="font-medium text-sm text-muted">
                      {all ? t.conversationsLess : t.conversationsAll}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {memory?.dumps ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push("/dumps")}
                className="flex-row items-center gap-3 py-2 active:opacity-70"
              >
                <Text className="flex-1 font-display text-xl tracking-tight text-fg">
                  {t.memoryTitle}
                </Text>
                <Text className="text-sm text-muted">
                  {fmt(t.memoryCounts.dumps, { count: memory.dumps })}
                </Text>
                <ArrowRightIcon size={16} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </Screen>
  );
}

/** Bulle de discussion : ronde, sauf le coin d'où elle parle. */
const BUBBLE = {
  borderTopLeftRadius: 26,
  borderTopRightRadius: 24,
  borderBottomRightRadius: 26,
  borderBottomLeftRadius: 7,
};

/** « Aujourd'hui », « Hier », puis la date. */
function when(iso: string, t: { today: string; yesterday: string }) {
  const date = new Date(iso);
  const day = new Date();
  if (date.toDateString() === day.toDateString()) return t.today;
  day.setDate(day.getDate() - 1);
  if (date.toDateString() === day.toDateString()) return t.yesterday;
  return new Intl.DateTimeFormat(deviceLocale, {
    day: "numeric",
    month: "long",
  }).format(date);
}

import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  askBrain,
  BRAIN_KEY,
  errorKey,
  fmt,
  useConversation,
  type ChatMessage,
} from "@/brain/model";
import { AskField, AssistantMessage, UserBubble } from "@/brain/parts";
import { useBrainT } from "@/i18n/brain-messages";
import { ApiError } from "@/lib/api";
import { takeHandOff } from "@/lib/handoff";
import { rpcOk } from "@/lib/rpc";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { Entity } from "@/ui/entity";
import { ArrowLeftIcon } from "@/ui/icons";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";

/** Une conversation avec son cerveau (« new » + ?q= : nouvelle question). */
export default function ConversationScreen() {
  const { conversationId, q } = useLocalSearchParams<{
    conversationId: string;
    q?: string;
  }>();
  const isNew = conversationId === "new";
  const t = useBrainT().brain;
  const conversation = useConversation(isNew ? null : conversationId);

  if (!isNew && conversation.isPending)
    return (
      <Shell title="">
        <SkeletonCard lines={4} />
      </Shell>
    );
  if (!isNew && !conversation.data)
    return (
      <Shell title="">
        <Text className="text-base text-muted">
          {conversation.error instanceof ApiError &&
          conversation.error.status === 404
            ? t.errors.notFound
            : t.errors.generic}
        </Text>
      </Shell>
    );
  return (
    <Chat
      initialId={isNew ? null : conversationId}
      initialTitle={conversation.data?.title ?? q ?? ""}
      initialMessages={conversation.data?.messages ?? []}
      remaining={conversation.data?.remaining ?? 1}
      firstQuestion={isNew ? (q ?? null) : null}
    />
  );
}

function Shell({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useBrainT().brain;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <Backdrop />
      <View className="flex-row items-center gap-3 px-5 py-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.back}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/brain")
          }
          hitSlop={8}
          className="active:opacity-80"
        >
          {/* Comme le web : la goutte verte de retour. */}
          <Entity
            size={44}
            fixed
            gradient={[colors.accent, colors.accent, colors.accent]}
          >
            <ArrowLeftIcon
              size={20}
              color={colors.onAccent}
              strokeWidth={2.2}
            />
          </Entity>
        </Pressable>
        <Text
          numberOfLines={1}
          className="flex-1 font-display text-lg tracking-tight text-fg"
        >
          {title}
        </Text>
        {aside}
      </View>
      <View className="flex-1 px-5">{children}</View>
    </View>
  );
}

function Chat({
  initialId,
  initialTitle,
  initialMessages,
  remaining: initialRemaining,
  firstQuestion,
}: {
  initialId: string | null;
  initialTitle: string;
  initialMessages: ChatMessage[];
  remaining: number;
  firstQuestion: string | null;
}) {
  const t = useBrainT().brain;
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const [id, setId] = useState(initialId);
  const [messages, setMessages] = useState(initialMessages);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{
    key: keyof typeof t.errors;
    question: string;
  } | null>(null);
  const [remaining, setRemaining] = useState(initialRemaining);
  // Question venue d'un lien externe : préremplie ; posée dans l'app : envoyée tout de suite.
  const [draft, setDraft] = useState(firstQuestion ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const started = useRef(false);

  async function ask(question: string) {
    const clean = question.trim();
    if (!clean || pending) return;
    setError(null);
    setDraft("");
    setMessages((list) => [
      ...list,
      {
        id: `local-${list.length}`,
        role: "user",
        content: clean,
        sources: [],
        actions: [],
      },
    ]);
    setPending(true);
    try {
      const result = await askBrain(id, clean);
      setId(result.conversationId);
      setMessages((list) => [...list, result.message]);
      setRemaining((count) => Math.max(0, count - 1));
      void client.invalidateQueries({ queryKey: BRAIN_KEY, exact: true });
      // La conversation gardée en mémoire est dépassée : rechargée à la prochaine ouverture.
      client.removeQueries({ queryKey: [...BRAIN_KEY, result.conversationId] });
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : "network";
      setError({ key: errorKey(code), question: clean });
      if (code === "quota") setRemaining(0);
    } finally {
      setPending(false);
    }
  }

  // Nouvelle conversation : la question posée sur l'onglet part tout de suite (une fois).
  useEffect(() => {
    if (firstQuestion && !started.current) {
      started.current = true;
      if (takeHandOff(firstQuestion))
        queueMicrotask(() => void ask(firstQuestion));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstQuestion]);

  const remove = async () => {
    if (!id) return router.back();
    await rpcOk("brain", "deleteConversationAction", id).catch(() => null);
    void client.invalidateQueries({ queryKey: BRAIN_KEY, exact: true });
    router.back();
  };

  return (
    <Shell
      title={
        messages[0]?.content && !initialTitle
          ? messages[0].content
          : initialTitle
      }
      aside={
        id ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              confirmDelete ? void remove() : setConfirmDelete(true)
            }
            className="rounded-full px-3 py-2 active:opacity-70"
          >
            <Text
              className={`text-sm font-semibold ${confirmDelete ? "text-danger" : "text-muted"}`}
            >
              {confirmDelete ? t.deleteConfirmYes : t.delete}
            </Text>
          </Pressable>
        ) : null
      }
    >
      <KeyboardAvoidingView
        behavior="padding"
        className="flex-1"
        keyboardVerticalOffset={insets.top + 60}
      >
        <ScrollView
          ref={scroll}
          onContentSizeChange={() =>
            scroll.current?.scrollToEnd({ animated: true })
          }
          contentContainerClassName="gap-5 pb-6 pt-2"
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((message) =>
            message.role === "user" ? (
              <UserBubble key={message.id} text={message.content} />
            ) : (
              <AssistantMessage key={message.id} message={message} />
            ),
          )}
          {pending ? (
            <Animated.View entering={FadeIn} className="flex-row gap-3">
              <Entity size={36} lively />
              <View className="flex-1 gap-2">
                <View className="flex-row items-center gap-2 pt-2">
                  <Text className="font-medium text-xs text-accent">
                    {t.thinking}
                  </Text>
                  <View className="flex-row gap-1">
                    {[0, 1, 2].map((i) => (
                      <View
                        key={i}
                        className="size-1.5 rounded-full bg-accent"
                        style={{ opacity: 0.4 + i * 0.25 }}
                      />
                    ))}
                  </View>
                </View>
                <View className="gap-2.5 rounded-4xl rounded-tl-lg bg-surface/70 px-5 py-4">
                  <Skeleton width="90%" height={12} />
                  <Skeleton width="60%" height={12} />
                </View>
              </View>
            </Animated.View>
          ) : null}
          {error ? (
            <View className="flex-row flex-wrap items-center gap-3 rounded-4xl bg-surface/70 px-5 py-4">
              <Text className="flex-1 text-sm text-soft">
                {t.errors[error.key]}
              </Text>
              {error.key !== "quota" && error.key !== "notFound" ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    const question = error.question;
                    setMessages((list) =>
                      list.at(-1)?.role === "user" ? list.slice(0, -1) : list,
                    );
                    void ask(question);
                  }}
                >
                  <Text className="font-medium text-sm text-accent">
                    {t.retry}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
        <View
          className="gap-1 pt-2"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <AskField
            value={draft}
            onChange={setDraft}
            onSubmit={() => void ask(draft)}
            disabled={pending || remaining === 0}
            docked
          />
          {remaining <= 10 ? (
            <Text className="px-5 text-[11px] text-muted">
              {fmt(t.quotaLeft, { count: remaining })}
            </Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Shell>
  );
}

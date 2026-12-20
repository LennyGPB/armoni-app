import { router } from "expo-router";
import { Pressable, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useBrainT } from "@/i18n/brain-messages";
import { handOff } from "@/lib/handoff";
import { useTheme } from "@/theme/theme";
import { Entity } from "@/ui/entity";
import { ArrowRightIcon } from "@/ui/icons";

import {
  appHref,
  type BrainHit,
  type BrainSource,
  type ChatMessage,
} from "./model";

/** **gras** en ligne (le reste du markdown est rendu tel quel, sans HTML). */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <Text key={i} className="font-semibold text-fg">
        {part.slice(2, -2)}
      </Text>
    ) : (
      part.replace(/(^|\s)[*_]([^*_]+)[*_]/g, "$1$2")
    ),
  );
}

/** Réponse du cerveau : paragraphes et listes « - ». */
export function AnswerText({ text }: { text: string }) {
  const { colors } = useTheme();
  const blocks: { type: "p" | "ul"; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      blocks.push({ type: "p", lines: [] });
      continue;
    }
    const item = /^[-•*]\s+(.*)$/.exec(line);
    const type = item ? "ul" : "p";
    const last = blocks.at(-1);
    const content = item ? item[1] : line;
    if (
      last &&
      last.type === type &&
      (type === "ul" || last.lines.length === 0)
    )
      last.lines.push(content);
    else blocks.push({ type, lines: [content] });
  }
  return (
    <View className="gap-2.5">
      {blocks
        .filter((block) => block.lines.length > 0)
        .map((block, index) =>
          block.type === "ul" ? (
            <View key={index} className="gap-1.5">
              {block.lines.map((line, i) => (
                <View key={i} className="flex-row gap-2.5">
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      marginTop: 10,
                      backgroundColor: colors.accent,
                      borderTopLeftRadius: 1,
                      borderTopRightRadius: 3,
                      borderBottomRightRadius: 3,
                      borderBottomLeftRadius: 3,
                      transform: [{ rotate: "45deg" }],
                    }}
                  />
                  <Text className="flex-1 text-[15px] leading-6 text-fg">
                    <Inline text={line} />
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text key={index} className="text-[15px] leading-6 text-fg">
              <Inline text={block.lines.join(" ")} />
            </Text>
          ),
        )}
    </View>
  );
}

export function UserBubble({ text }: { text: string }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(250)}
      className="max-w-[85%] self-end rounded-4xl rounded-br-lg border border-accent/20 bg-accent/15 px-5 py-3"
    >
      <Text className="text-[15px] leading-6 text-fg">{text}</Text>
    </Animated.View>
  );
}

export function AssistantMessage({ message }: { message: ChatMessage }) {
  const t = useBrainT().brain;
  const { colors } = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.duration(300)}
      className="flex-row gap-3"
    >
      <Entity size={36} still />
      <View className="flex-1 gap-3">
        <View className="rounded-4xl rounded-tl-lg bg-surface/70 px-5 py-4">
          <AnswerText text={message.content} />
        </View>
        {message.actions.length > 0 ? (
          <View className="gap-3 rounded-4xl border border-accent/25 bg-accent/10 p-4">
            <View className="flex-row items-center gap-2.5">
              <View
                style={{
                  width: 10,
                  height: 10,
                  backgroundColor: colors.accent,
                  borderTopLeftRadius: 1,
                  borderTopRightRadius: 5,
                  borderBottomRightRadius: 5,
                  borderBottomLeftRadius: 5,
                  transform: [{ rotate: "45deg" }],
                }}
              />
              <Text className="font-semibold text-xs uppercase tracking-[2.4px] text-accent">
                {t.actionReady}
              </Text>
            </View>
            {message.actions.map((action) => (
              <Text key={action.instruction} className="text-sm text-fg">
                {action.instruction}
              </Text>
            ))}
            <Text className="text-xs text-muted">{t.actionHint}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: "/dump",
                  params: {
                    text: handOff(
                      message.actions.map((a) => a.instruction).join("\n"),
                    ),
                  },
                })
              }
              className="h-9 flex-row items-center gap-1.5 self-start rounded-full bg-accent px-4 active:opacity-80"
            >
              <Text className="text-sm font-semibold text-on-accent">
                {t.actionOpen}
              </Text>
              <ArrowRightIcon size={16} color={colors.onAccent} />
            </Pressable>
          </View>
        ) : null}
        {message.sources.length > 0 ? (
          <View className="gap-2">
            <Text className="font-semibold text-[11px] uppercase tracking-[2.2px] text-muted">
              {t.sources}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {message.sources.map((source) => (
                <SourceChip
                  key={source.ref}
                  source={source}
                  label={t.kinds[source.kind]}
                />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

function SourceChip({ source, label }: { source: BrainSource; label: string }) {
  const href = appHref(source.href);
  return (
    <Pressable
      accessibilityRole={href ? "link" : undefined}
      disabled={!href}
      onPress={() => href && router.push(href)}
      className="max-w-full flex-row items-center gap-1.5 rounded-full border border-fg/10 bg-surface/70 px-3 py-1.5"
    >
      <Text className="text-xs text-accent">{label}</Text>
      <Text numberOfLines={1} className="max-w-48 text-xs text-fg">
        {source.title}
      </Text>
    </Pressable>
  );
}

/** Un résultat de la recherche instantanée. */
export function HitRow({ hit }: { hit: BrainHit }) {
  const t = useBrainT().brain;
  const { colors } = useTheme();
  const href = appHref(hit.href);
  return (
    <Pressable
      accessibilityRole={href ? "link" : undefined}
      disabled={!href}
      onPress={() => href && router.push(href)}
      className="flex-row items-center gap-3 rounded-2xl px-3 py-2.5 active:bg-fg/6"
    >
      <Text numberOfLines={1} className="w-20 text-xs font-medium text-accent">
        {t.kinds[hit.kind]}
      </Text>
      <Text numberOfLines={1} className="flex-1 text-sm text-fg">
        {hit.title}
      </Text>
      {href ? <ArrowRightIcon size={16} color={colors.muted} /> : null}
    </Pressable>
  );
}

/** Forme organique du bouton d'envoi (goutte, comme le web). */
const BLOB = {
  borderTopLeftRadius: 25,
  borderTopRightRadius: 18,
  borderBottomRightRadius: 24,
  borderBottomLeftRadius: 20,
} as const;

/** Champ de question + bouton d'envoi (goutte). */
export function AskField({
  value,
  onChange,
  onSubmit,
  disabled,
  autoFocus,
  docked = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  autoFocus?: boolean;
  /** En conversation, en bas : plus petit. */
  docked?: boolean;
}) {
  const t = useBrainT().brain;
  const { colors } = useTheme();
  const canSend = value.trim().length > 0 && !disabled;
  return (
    <View
      className={
        docked
          ? "flex-row items-end gap-2 rounded-4xl border border-fg/10 bg-surface/80 p-2 pl-5"
          : "flex-row items-end gap-2 border border-fg/10 bg-surface"
      }
      // Rayon et marges en style : ces valeurs manquent à l'échelle des classes.
      style={
        docked ? undefined : { borderRadius: 34, padding: 6, paddingLeft: 24 }
      }
    >
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={t.placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={t.inputLabel}
        multiline
        maxLength={1000}
        autoFocus={autoFocus}
        editable={!disabled}
        submitBehavior="submit"
        returnKeyType="send"
        onSubmitEditing={() => canSend && onSubmit()}
        className={
          docked
            ? "max-h-40 min-h-11 flex-1 py-2.5 text-[15px] leading-6 text-fg"
            : "max-h-60 min-h-14 flex-1 py-3.5 font-display text-xl leading-7 text-fg"
        }
        style={{ outlineStyle: "none" } as object}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.send}
        disabled={!canSend}
        onPress={onSubmit}
        className={`${docked ? "size-11" : "size-14"} items-center justify-center bg-accent active:opacity-80 ${canSend ? "" : "opacity-50"}`}
        style={BLOB}
      >
        <View style={{ transform: [{ rotate: "-90deg" }] }}>
          <ArrowRightIcon size={docked ? 20 : 26} color={colors.onAccent} />
        </View>
      </Pressable>
    </View>
  );
}

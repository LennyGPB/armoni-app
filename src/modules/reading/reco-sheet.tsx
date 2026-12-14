import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useReadingT } from "@/i18n/reading-messages";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { GlassSheet } from "@/ui/glass-sheet";
import { ArrowRightIcon } from "@/ui/icons";

import type { Recommendation } from "./model";
import { BookCover } from "./parts";

export type RecoAnswer = "add" | "already_read" | "dismiss";

/** Fiche d'une reco : la raison, puis J'ajoute / Déjà lu / Pas pour moi. */
export function RecoSheet({
  reco,
  onClose,
  onAnswer,
}: {
  reco: Recommendation | null;
  onClose: () => void;
  onAnswer: (reco: Recommendation, action: RecoAnswer) => void;
}) {
  const t = useReadingT();
  const { colors } = useTheme();
  return (
    <GlassSheet open={reco !== null} onClose={onClose}>
      {reco ? (
        <>
          <View className="flex-row items-end gap-4">
            <BookCover uri={reco.book.coverUrl} width={72} />
            <View className="flex-1 gap-1">
              <Text
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: colors.read }}
              >
                {t.recos.categories[reco.category]}
              </Text>
              <Text
                className="font-display text-xl leading-6 text-fg"
                numberOfLines={3}
              >
                {reco.book.title}
              </Text>
              {reco.book.author ? (
                <Text className="text-sm text-muted" numberOfLines={1}>
                  {reco.book.author}
                </Text>
              ) : null}
            </View>
          </View>
          <Text className="text-base leading-6 text-soft">{reco.reason}</Text>
          <View className="gap-2">
            <Button
              label={t.recos.addToList}
              onPress={() => onAnswer(reco, "add")}
            />
            <Button
              label={t.recos.alreadyRead}
              variant="secondary"
              onPress={() => onAnswer(reco, "already_read")}
            />
          </View>
          <View className="flex-row items-center justify-between">
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => {
                onClose();
                router.push(`/reading/${reco.book.id}` as Href);
              }}
              className="flex-row items-center gap-1.5"
            >
              <Text className="text-sm font-medium text-soft">
                {t.recos.seeBook}
              </Text>
              <ArrowRightIcon size={16} color={colors.soft} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => onAnswer(reco, "dismiss")}
            >
              <Text className="text-sm text-muted">{t.recos.dismiss}</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </GlassSheet>
  );
}

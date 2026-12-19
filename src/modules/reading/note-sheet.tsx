import { useState } from "react";
import { Text, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { useReadingT } from "@/i18n/reading-messages";
import { useReadingOwnT } from "@/i18n/reading-own-messages";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { LiquidButton } from "@/ui/liquid-button";

import {
  NOTE_KIND_LABELS,
  NOTE_KINDS,
  readingAction,
  useReadingMutation,
  type NoteKind,
} from "./model";

/** Garder une phrase du livre, ou une idée qu'il donne. */
export function NoteSheet({
  bookId,
  onClose,
}: {
  bookId: string;
  onClose: () => void;
}) {
  const t = useReadingT();
  const own = useReadingOwnT();
  const kinds = NOTE_KIND_LABELS[deviceLocale];
  const [kind, setKind] = useState<NoteKind>("QUOTE");
  const [content, setContent] = useState("");
  const [page, setPage] = useState("");
  const add = useReadingMutation(() =>
    readingAction("addBookNote", {
      bookId,
      kind,
      content,
      page: Number(page) > 0 ? Math.min(10000, Number(page)) : null,
    }),
  );
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{own.note}</Text>
      <ChipGroup
        linked
        options={NOTE_KINDS.map((value) => ({ value, label: kinds[value] }))}
        value={[kind]}
        onChange={(next) =>
          setKind(NOTE_KINDS.find((v) => v === next[0]) ?? kind)
        }
      />
      <BareInput
        accessibilityLabel={t.detail.notePlaceholder}
        placeholder={t.detail.notePlaceholder}
        value={content}
        maxLength={1000}
        multiline
        autoFocus
        onChangeText={setContent}
      />
      <View className="border-t border-fg/8 pt-2">
        <BareInput
          accessibilityLabel={own.notePage}
          placeholder={own.notePage}
          keyboardType="number-pad"
          maxLength={5}
          value={page}
          onChangeText={(text) => setPage(text.replace(/\D/g, ""))}
        />
      </View>
      {add.isError ? (
        <Text className="text-sm text-danger">{t.errors.generic}</Text>
      ) : null}
      <LiquidButton
        label={t.detail.addNote}
        disabled={!content.trim()}
        loading={add.isPending}
        onPress={() => add.mutate(undefined, { onSuccess: onClose })}
      />
    </GlassSheet>
  );
}

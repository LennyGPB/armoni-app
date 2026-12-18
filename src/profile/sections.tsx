import { LinkedBadges } from "@/onboarding/reveal-parts";
import { keywords } from "@/onboarding/keywords";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { useProfileT } from "@/i18n/profile-messages";
import { api } from "@/lib/api";
import { rpcOk } from "@/lib/rpc";
import {
  AspirationsField,
  IdentityField,
  InterestsField,
  RhythmField,
} from "@/onboarding/fields";
import { ToneField } from "@/onboarding/tone-field";
import { useOnboardingT } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { HighlightedText } from "@/ui/highlighted-text";
import { PencilIcon, SparkIcon } from "@/ui/icons";

import { Card, ProfileBlock } from "./block";

import {
  fmt,
  saveSection,
  useProfileMutation,
  type ProfilePage,
  type ProfileSection,
  type ProfileSections,
} from "./model";

/** Libellés des réponses de l'onboarding (une valeur libre s'affiche telle quelle). */
function useLabels() {
  const o = useOnboardingT().options;
  const pick = (map: Record<string, string>, v: string) => map[v] ?? v;
  return {
    identity: (v: string) => pick(o.identity, v),
    aspiration: (v: string) => pick(o.aspirations, v),
    interest: (v: string) => pick(o.interests, v),
    chronotype: (v: string) => pick(o.chronotype, v),
    dailyTime: (v: string) => pick(o.dailyTime, v),
    tone: (v: keyof typeof o.tone) => o.tone[v].name,
  };
}

// ─── Portrait ────────────────────────────────────────────────

export function PortraitBlock({ aiSummary }: { aiSummary: string | null }) {
  const t = useProfileT().page;
  const { colors } = useTheme();
  const regenerate = useProfileMutation(() =>
    api("/onboarding/generate", { method: "POST", timeout: 60_000 }),
  );
  const [open, setOpen] = useState(false);
  const words = aiSummary ? keywords(aiSummary) : [];
  return (
    <View className="gap-6">
      {words.length > 0 ? <LinkedBadges words={words} delay={150} /> : null}
      <Card>
        {/* L'essentiel est dans les gouttes : le texte entier au tap. */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((v) => !v)}
          className="gap-2 active:opacity-80"
        >
          <View className="flex-row items-center justify-between">
            <Text className="font-display text-lg tracking-tight text-fg">
              {t.portrait}
            </Text>
            <Text className="font-semibold text-accent">
              {open ? "–" : "•••"}
            </Text>
          </View>
          <Text
            numberOfLines={open ? undefined : 3}
            className={`text-base leading-relaxed ${aiSummary ? "text-fg" : "text-muted"}`}
          >
            {aiSummary ? <HighlightedText text={aiSummary} /> : t.noPortrait}
          </Text>
        </Pressable>
        {regenerate.isError ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {t.regenerateError}
          </Text>
        ) : null}
        {open || !aiSummary ? (
          <Button
            label={t.regenerate}
            variant="secondary"
            icon={<SparkIcon size={20} color={colors.fg} />}
            loading={regenerate.isPending}
            onPress={() => regenerate.mutate(undefined)}
            className="self-start"
          />
        ) : null}
      </Card>
    </View>
  );
}

// ─── Suggestions de profil (issues des dumps) ────────────────

export function SuggestionsBlock({
  suggestions,
}: {
  suggestions: ProfilePage["suggestions"];
}) {
  const t = useProfileT();
  const label = useLabels();
  const resolve = useProfileMutation(
    ({ id, accept }: { id: string; accept: boolean }) =>
      rpcOk("profile", "resolveSuggestion", id, accept),
  );
  return (
    <ProfileBlock title={t.page.suggestions} hint={t.page.suggestionsHint} bare>
      {suggestions.map((s) => (
        <View
          key={s.id}
          className="gap-3 rounded-[22px] rounded-bl-[8px] border border-dashed border-accent/50 bg-accent/6 p-4"
        >
          <View className="gap-1">
            <Text className="font-medium text-xs text-muted">
              {t.fields[s.field]}
            </Text>
            <Text className="font-medium text-base text-fg">
              {s.field === "chronotype"
                ? label.chronotype(s.value)
                : s.field === "dailyTime"
                  ? label.dailyTime(s.value)
                  : s.value}
            </Text>
            <Text className="text-sm italic text-soft">{s.reason}</Text>
          </View>
          <View className="flex-row gap-2">
            <Button
              label={t.page.accept}
              disabled={resolve.isPending}
              onPress={() => resolve.mutate({ id: s.id, accept: true })}
            />
            <Button
              label={t.page.dismiss}
              variant="ghost"
              disabled={resolve.isPending}
              onPress={() => resolve.mutate({ id: s.id, accept: false })}
            />
          </View>
        </View>
      ))}
    </ProfileBlock>
  );
}

// ─── Sections modifiables ────────────────────────────────────

const SECTIONS: ProfileSection[] = [
  "identity",
  "aspirations",
  "interests",
  "rhythm",
  "tone",
];

export function SectionsBlock({ initial }: { initial: ProfileSections }) {
  const t = useProfileT().page;
  const o = useOnboardingT();
  const { colors } = useTheme();
  const label = useLabels();
  const [editing, setEditing] = useState<ProfileSection | null>(null);
  const [draft, setDraft] = useState(initial);
  const save = useProfileMutation((section: ProfileSection) =>
    saveSection(section, draft),
  );

  const join = (values: string[]) =>
    values.length ? values.join(" · ") : t.empty;
  const content: Record<ProfileSection, string> = {
    identity: join([
      ...initial.identity.identityTags.map(label.identity),
      ...(initial.identity.identity ? [initial.identity.identity] : []),
    ]),
    aspirations: join(initial.aspirations.map(label.aspiration)),
    interests: join(initial.interests.map(label.interest)),
    rhythm: join(
      [
        initial.rhythm.chronotype
          ? label.chronotype(initial.rhythm.chronotype)
          : null,
        initial.rhythm.dailyTime
          ? label.dailyTime(initial.rhythm.dailyTime)
          : null,
      ].filter((v): v is string => v !== null),
    ),
    tone: label.tone(initial.tone),
  };

  function open(section: ProfileSection) {
    setDraft(initial);
    save.reset();
    setEditing(section);
  }

  return (
    <View>
      <Card padded={false}>
        {SECTIONS.map((section, i) => (
          <Pressable
            key={section}
            accessibilityRole="button"
            accessibilityLabel={fmt(t.editSection, { section: t[section] })}
            onPress={() => open(section)}
            className={`flex-row items-start gap-3 py-4 pl-6 pr-3 active:bg-fg/6 ${i > 0 ? "border-t border-fg/8" : ""}`}
          >
            <View className="flex-1 gap-1">
              <Text className="font-medium text-sm text-muted">
                {t[section]}
              </Text>
              <Text className="text-base text-fg">{content[section]}</Text>
            </View>
            <View className="size-11 items-center justify-center">
              <PencilIcon size={20} color={colors.soft} />
            </View>
          </Pressable>
        ))}
      </Card>

      <GlassSheet open={editing !== null} onClose={() => setEditing(null)}>
        <ScrollView
          contentContainerClassName="gap-5 pb-2"
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: 560 }}
        >
          <Text className="font-display text-2xl text-fg">
            {editing ? t[editing] : ""}
          </Text>
          {save.isError ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t.saveError}
            </Text>
          ) : null}
          {editing === "identity" ? (
            <>
              <IdentityField
                value={draft.identity}
                onChange={(identity) => setDraft({ ...draft, identity })}
              />
              <BareInput
                accessibilityLabel={o.onboarding.identityDetail.label}
                placeholder={o.onboarding.identityDetail.placeholder}
                defaultValue={draft.identity.identity ?? ""}
                maxLength={200}
                multiline
                onChangeText={(text) =>
                  setDraft({
                    ...draft,
                    identity: { ...draft.identity, identity: text || null },
                  })
                }
              />
            </>
          ) : null}
          {editing === "aspirations" ? (
            <AspirationsField
              value={draft.aspirations}
              onChange={(aspirations) => setDraft({ ...draft, aspirations })}
            />
          ) : null}
          {editing === "interests" ? (
            <InterestsField
              value={draft.interests}
              onChange={(interests) => setDraft({ ...draft, interests })}
            />
          ) : null}
          {editing === "rhythm" ? (
            <RhythmField
              value={draft.rhythm}
              onChange={(rhythm) => setDraft({ ...draft, rhythm })}
            />
          ) : null}
          {editing === "tone" ? (
            <ToneField
              value={draft.tone}
              onChange={(tone) => setDraft({ ...draft, tone })}
            />
          ) : null}
        </ScrollView>
        <Button
          label={t.save}
          loading={save.isPending}
          disabled={editing === "aspirations" && draft.aspirations.length === 0}
          onPress={() => {
            if (!editing) return;
            save.mutate(editing, { onSuccess: () => setEditing(null) });
          }}
        />
      </GlassSheet>
    </View>
  );
}

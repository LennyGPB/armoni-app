import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { useProfileT } from "@/i18n/profile-messages";
import { useProfileOwnT } from "@/i18n/profile-own-messages";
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
import { BubbleIcon } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { HighlightedText } from "@/ui/highlighted-text";
import {
  HeartIcon,
  PencilIcon,
  SmileIcon,
  SparkIcon,
  SunIcon,
  TargetIcon,
  UserIcon,
  WaveIcon,
  type IconComponent,
} from "@/ui/icons";

import { ProfileBlock } from "./block";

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

/** Ce qu'Armoni sait : l'essentiel, le texte entier au tap. */
export function PortraitBlock({ aiSummary }: { aiSummary: string | null }) {
  const t = useProfileT().page;
  const own = useProfileOwnT();
  const { colors } = useTheme();
  const regenerate = useProfileMutation(() =>
    api("/onboarding/generate", { method: "POST", timeout: 60_000 }),
  );
  const [open, setOpen] = useState(false);
  return (
    <ProfileBlock title={own.about} icon={SparkIcon}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        disabled={!aiSummary}
        onPress={() => setOpen((v) => !v)}
        className="gap-2 active:opacity-80"
      >
        <Text
          numberOfLines={open ? undefined : 3}
          className={`text-base leading-relaxed ${aiSummary ? "text-fg" : "text-muted"}`}
        >
          {aiSummary ? <HighlightedText text={aiSummary} /> : t.noPortrait}
        </Text>
        {aiSummary ? (
          <Text className="font-medium text-sm text-accent">
            {open ? own.less : own.more}
          </Text>
        ) : null}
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
        />
      ) : null}
    </ProfileBlock>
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
    <ProfileBlock
      title={t.page.suggestions}
      icon={WaveIcon}
      hint={t.page.suggestionsHint}
    >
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

const SECTIONS: { key: ProfileSection; icon: IconComponent }[] = [
  { key: "identity", icon: UserIcon },
  { key: "aspirations", icon: TargetIcon },
  { key: "interests", icon: HeartIcon },
  { key: "rhythm", icon: SunIcon },
  { key: "tone", icon: SmileIcon },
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

  const content: Record<ProfileSection, string[]> = {
    identity: [
      ...initial.identity.identityTags.map(label.identity),
      ...(initial.identity.identity ? [initial.identity.identity] : []),
    ],
    aspirations: initial.aspirations.map(label.aspiration),
    interests: initial.interests.map(label.interest),
    rhythm: [
      initial.rhythm.chronotype
        ? label.chronotype(initial.rhythm.chronotype)
        : null,
      initial.rhythm.dailyTime
        ? label.dailyTime(initial.rhythm.dailyTime)
        : null,
    ].filter((v): v is string => v !== null),
    tone: [label.tone(initial.tone)],
  };

  function open(section: ProfileSection) {
    setDraft(initial);
    save.reset();
    setEditing(section);
  }

  return (
    <View>
      <View className="rounded-4xl border border-fg/12 px-5 py-1">
        {SECTIONS.map(({ key, icon }, i) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={fmt(t.editSection, { section: t[key] })}
            onPress={() => open(key)}
            className={`flex-row gap-3 py-4 active:opacity-60 ${i > 0 ? "border-t border-fg/8" : ""}`}
          >
            <BubbleIcon tone="entity" icon={icon} size={36} />
            <View className="flex-1 gap-2.5 pt-2">
              <View className="flex-row items-center gap-3">
                <Text className="flex-1 font-semibold text-sm text-accent">
                  {t[key]}
                </Text>
                <PencilIcon size={16} color={colors.muted} />
              </View>
              {content[key].length > 0 ? (
                <View className="flex-row flex-wrap gap-2">
                  {content[key].map((value) => (
                    <View
                      key={value}
                      className="max-w-full rounded-[18px] bg-accent/10 px-3.5 py-1.5"
                    >
                      <Text className="text-[15px] text-fg">{value}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text className="text-[15px] text-muted">{t.empty}</Text>
              )}
            </View>
          </Pressable>
        ))}
      </View>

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

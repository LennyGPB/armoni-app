import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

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
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { HighlightedText } from "@/ui/highlighted-text";
import {
  BoltIcon,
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
import { ToneBlock } from "@/ui/tone-block";

import { Constellation } from "./constellation";
import {
  fmt,
  saveSection,
  useProfileMutation,
  type ProfilePage,
  type ProfileSection,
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
    <ToneBlock tone="entity" icon={WaveIcon} title={t.page.suggestions}>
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
    </ToneBlock>
  );
}

// ─── Toi ─────────────────────────────────────────────────────

const ICONS: Record<ProfileSection, IconComponent> = {
  identity: UserIcon,
  aspirations: TargetIcon,
  interests: HeartIcon,
  rhythm: SunIcon,
  tone: SmileIcon,
};
/** « Entrepreneur », « Indépendant » → « Entrepreneur, indépendant » (les sigles restent). */
const phrase = (values: string[]) =>
  values
    .map((v, i) =>
      i > 0 && v.charAt(1) === v.charAt(1).toLowerCase()
        ? v.charAt(0).toLowerCase() + v.slice(1)
        : v,
    )
    .join(", ");

const KEYS = Object.keys(ICONS) as ProfileSection[];

/**
 * Toi au centre, tes réponses en gouttes autour. Sous le dessin : ton titre et ton niveau, ou
 * les réponses de la goutte touchée, avec « Modifier ».
 */
export function YouBlock({ data }: { data: ProfilePage }) {
  const t = useProfileT().page;
  const own = useProfileOwnT();
  const o = useOnboardingT();

  const label = useLabels();
  const initial = data.sections;
  const [shown, setShown] = useState<ProfileSection | null>(null);
  const [editing, setEditing] = useState<ProfileSection | null>(null);
  const [reading, setReading] = useState(false);
  const [draft, setDraft] = useState(initial);
  const save = useProfileMutation((section: ProfileSection) =>
    saveSection(section, draft),
  );

  const answers: Record<ProfileSection, string[]> = {
    identity: initial.identity.identityTags.map(label.identity),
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
  const detail = shown === "identity" ? initial.identity.identity : null;

  function edit(section: ProfileSection) {
    setDraft(initial);
    save.reset();
    setEditing(section);
  }

  return (
    <View className="gap-5">
      <Constellation
        stars={KEYS.map((key) => ({
          key,
          label: own.stars[key],
          icon: ICONS[key],
        }))}
        selected={shown}
        homeLabel={own.you}
        onSelect={(key) => setShown(key as ProfileSection | null)}
      />

      {/* Hauteur réservée : la suite de la page ne saute pas d'une goutte à l'autre. */}
      <View style={{ minHeight: 150 }}>
        <Animated.View
          key={shown ?? "you"}
          entering={FadeInDown.delay(shown ? 220 : 0).duration(280)}
        >
          {shown ? (
            <View className="items-center gap-4">
              {answers[shown].length > 0 || detail ? (
                <View className="items-center gap-2">
                  {answers[shown].length > 0 ? (
                    <Text className="text-center font-display text-2xl leading-8 tracking-tight text-fg">
                      {phrase(answers[shown])}
                    </Text>
                  ) : null}
                  {detail ? (
                    <Text
                      numberOfLines={3}
                      className="text-center text-base leading-6 text-soft"
                    >
                      {detail}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Text className="text-center font-display text-2xl leading-8 text-muted">
                  {own.nothing}
                </Text>
              )}
              <SmallAction
                icon={PencilIcon}
                label={t.edit}
                hint={fmt(t.editSection, { section: t[shown] })}
                onPress={() => edit(shown)}
              />
            </View>
          ) : (
            <View className="items-center gap-4">
              <View className="items-center gap-1.5">
                {data.startTitle ? (
                  <Text className="text-center font-display text-[30px] leading-[38px] tracking-tight text-fg">
                    {data.startTitle}
                  </Text>
                ) : null}
                <Text className="text-center text-base text-soft">
                  {own.tapHint}
                </Text>
              </View>
              <View className="flex-row flex-wrap justify-center gap-2.5">
                <SmallAction
                  icon={BoltIcon}
                  label={fmt(own.level, { level: data.level })}
                  onPress={() => router.push("/progress")}
                />
                <SmallAction
                  icon={SparkIcon}
                  label={own.about}
                  onPress={() => setReading(true)}
                />
              </View>
            </View>
          )}
        </Animated.View>
      </View>

      <GlassSheet open={reading} onClose={() => setReading(false)}>
        <Portrait aiSummary={data.aiSummary} />
      </GlassSheet>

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

/** Petite pilule d'action, à la teinte de l'accent. */
function SmallAction({
  icon: Icon,
  label,
  hint,
  onPress,
}: {
  icon: IconComponent;
  label: string;
  hint?: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      hitSlop={6}
      onPress={onPress}
      className="h-11 flex-row items-center gap-2 rounded-full bg-accent/10 px-4 active:opacity-60"
    >
      <Icon size={16} color={colors.accent} strokeWidth={2.2} />
      <Text className="font-semibold text-sm text-accent">{label}</Text>
    </Pressable>
  );
}

/** Ce qu'Armoni sait de toi, en entier. */
function Portrait({ aiSummary }: { aiSummary: string | null }) {
  const t = useProfileT().page;
  const own = useProfileOwnT();
  const { colors } = useTheme();
  const regenerate = useProfileMutation(() =>
    api("/onboarding/generate", { method: "POST", timeout: 60_000 }),
  );
  return (
    <>
      <Text className="font-display text-2xl text-fg">{own.about}</Text>
      <ScrollView style={{ maxHeight: 440, flexGrow: 0 }}>
        <Text
          className={`text-[17px] leading-7 ${aiSummary ? "text-fg" : "text-muted"}`}
        >
          {aiSummary ? <HighlightedText text={aiSummary} /> : t.noPortrait}
        </Text>
      </ScrollView>
      {regenerate.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.regenerateError}
        </Text>
      ) : null}
      <Button
        label={t.regenerate}
        variant="secondary"
        icon={<SparkIcon size={20} color={colors.fg} />}
        loading={regenerate.isPending}
        onPress={() => regenerate.mutate(undefined)}
      />
    </>
  );
}

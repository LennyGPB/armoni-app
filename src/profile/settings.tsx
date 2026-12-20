import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { deviceLocale, deviceTimeZone, setLocale, type Locale } from "@/i18n";
import { useProfileT } from "@/i18n/profile-messages";
import { useProfileOwnT } from "@/i18n/profile-own-messages";
import { api } from "@/lib/api";
import { rpc, rpcOk } from "@/lib/rpc";
import { ACCENT_PALETTE, type AccentKey } from "@/theme/palette";
import { useTheme, type ThemeMode } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { CheckIcon, GlobeIcon, PaletteIcon } from "@/ui/icons";

import { ProfileBlock } from "./block";
import { fmt, useProfileMutation, type ProfilePage } from "./model";

// ─── Apparence : clair / sombre, accent ──────────────────────

const MODES: ThemeMode[] = ["system", "light", "dark"];

export function AppearanceBlock({
  accents,
  serverAccent,
}: {
  accents: ProfilePage["accents"];
  serverAccent: AccentKey;
}) {
  const t = useProfileT();
  const { scheme, mode, setMode, accent, setAccent } = useTheme();
  const [failed, setFailed] = useState(false);

  // L'accent enregistré côté serveur fait foi (autre appareil, version web).
  useEffect(() => setAccent(serverAccent), [serverAccent, setAccent]);

  const saveAccent = useProfileMutation((key: AccentKey) =>
    rpc<{ ok: boolean }>("progress", "setAccentAction", key).then((r) => {
      if (!r.ok) throw new Error("invalid");
    }),
  );

  function chooseAccent(key: AccentKey) {
    if (key === accent) return;
    const previous = accent;
    setFailed(false);
    setAccent(key);
    saveAccent.mutate(key, {
      onError: () => {
        setAccent(previous);
        setFailed(true);
      },
    });
  }

  function chooseMode(next: ThemeMode) {
    setMode(next);
    // Gardé aussi côté serveur (même réglage que la version web) ; sans effet si ça échoue.
    void api("/me", { method: "PATCH", body: { theme: next } }).catch(
      () => undefined,
    );
  }

  return (
    <ProfileBlock title={t.settings.appearance} icon={PaletteIcon}>
      <ChipGroup
        options={MODES.map((value) => ({
          value,
          label: t.settings.theme[value],
        }))}
        value={[mode]}
        onChange={([next]) => {
          if (next) chooseMode(next as ThemeMode);
        }}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingVertical: 8 }}
        accessibilityLabel={t.rewards.title}
      >
        {accents.map((option) => {
          const colors = ACCENT_PALETTE[option.key][scheme];
          const active = option.key === accent;
          const name = t.rewards.accent[option.key];
          return (
            <Pressable
              key={option.key}
              accessibilityRole="button"
              accessibilityState={{
                selected: active,
                disabled: !option.unlocked,
              }}
              accessibilityLabel={
                option.unlocked
                  ? name
                  : `${name}, ${fmt(t.rewards.unlockAt, { level: option.level })}`
              }
              disabled={!option.unlocked}
              onPress={() => chooseAccent(option.key)}
              className="w-16 items-center gap-1.5"
            >
              <View style={{ opacity: option.unlocked ? 1 : 0.35 }}>
                <Entity
                  size={48}
                  gradient={[
                    colors.entityPearl,
                    colors.entityTint,
                    colors.entityDeep,
                  ]}
                >
                  {active ? (
                    <CheckIcon size={18} color="#ffffff" strokeWidth={3} />
                  ) : null}
                </Entity>
              </View>
              <Text
                className={`text-xs ${active ? "font-semibold text-fg" : "text-soft"}`}
                numberOfLines={1}
              >
                {name}
              </Text>
              {!option.unlocked ? (
                <Text className="text-[11px] text-muted">
                  {fmt(t.rewards.unlockAt, { level: option.level })}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
      {failed ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.page.saveError}
        </Text>
      ) : null}
    </ProfileBlock>
  );
}

// ─── Langue et fuseau ────────────────────────────────────────

const LOCALES: Locale[] = ["fr", "en"];

/**
 * Langue : enregistrée sur l'appareil et côté serveur (textes de l'IA), puis l'app se recharge
 * pour l'appliquer partout (les textes sont lus au lancement).
 */
export function RegionBlock({ timeZone }: { timeZone: string }) {
  const t = useProfileT();
  const own = useProfileOwnT();
  const client = useQueryClient();
  const [switching, setSwitching] = useState(false);
  const saveZone = useProfileMutation((zone: string) =>
    rpcOk("profile", "updateTimeZone", zone),
  );

  async function chooseLocale(next: Locale) {
    if (next === deviceLocale || switching) return;
    setSwitching(true);
    // Côté serveur d'abord (textes de l'IA), puis bascule immédiate : la racine remonte
    // l'arbre dans la nouvelle langue et les données se rechargent.
    await api("/me", { method: "PATCH", body: { locale: next } }).catch(
      () => undefined,
    );
    setLocale(next);
    void client.invalidateQueries();
    // Textes déjà écrits (habitudes, portrait, quêtes, sport…) : traduits en arrière-plan.
    await api("/me/translate", { method: "POST", timeout: 75_000 })
      .then(() => client.invalidateQueries())
      .catch(() => undefined);
  }

  return (
    <ProfileBlock title={own.language} icon={GlobeIcon}>
      <ChipGroup
        options={LOCALES.map((value) => ({
          value,
          label: t.settings.language[value],
        }))}
        value={[deviceLocale]}
        onChange={([next]) => {
          if (next) void chooseLocale(next as Locale);
        }}
      />
      <View className="gap-1 pt-2">
        <Text className="text-sm text-muted">{t.page.timeZone}</Text>
        <Text className="text-base text-fg">{timeZone.replace(/_/g, " ")}</Text>
      </View>
      {deviceTimeZone && deviceTimeZone !== timeZone ? (
        <View className="gap-2">
          <Text className="text-sm text-soft">
            {fmt(t.page.timeZoneDetected, {
              timeZone: deviceTimeZone.replace(/_/g, " "),
            })}
          </Text>
          <Button
            label={t.page.useDetected}
            variant="secondary"
            loading={saveZone.isPending}
            onPress={() => saveZone.mutate(deviceTimeZone)}
          />
        </View>
      ) : null}
    </ProfileBlock>
  );
}

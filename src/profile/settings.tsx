import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { deviceLocale, deviceTimeZone, setLocale, type Locale } from "@/i18n";
import { useProfileT } from "@/i18n/profile-messages";
import { api } from "@/lib/api";
import { rpc, rpcOk } from "@/lib/rpc";
import { ACCENT_PALETTE, type AccentKey } from "@/theme/palette";
import { useTheme, type ThemeMode } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ChipGroup } from "@/ui/chips";
import { Entity } from "@/ui/entity";
import { CheckIcon, MinusIcon, PlusIcon } from "@/ui/icons";

import { ProfileBlock } from "./block";
import { fmt, shiftTime, useProfileMutation, type ProfilePage } from "./model";

// ─── Brief du matin / check-in du soir ───────────────────────

type Times = { briefTime: string; checkinTime: string };

/** Deux heures réglées par pas de 15 min ; enregistrées peu après le dernier changement. */
export function DailyTimesBlock({ initial }: { initial: Times }) {
  const t = useProfileT().times;
  const [times, setTimes] = useState(initial);
  const save = useProfileMutation((next: Times) =>
    rpcOk("profile", "updateDailyTimes", next),
  );
  const { mutate } = save;
  const changed = useRef(false);

  useEffect(() => {
    if (!changed.current) return;
    const timer = setTimeout(() => mutate(times), 700);
    return () => clearTimeout(timer);
  }, [times, mutate]);

  function shift(key: keyof Times, minutes: number) {
    changed.current = true;
    setTimes((prev) => ({ ...prev, [key]: shiftTime(prev[key], minutes) }));
  }

  return (
    <ProfileBlock title={t.title} hint={t.hint}>
      {(["briefTime", "checkinTime"] as const).map((key) => (
        <TimeStepper
          key={key}
          label={key === "briefTime" ? t.brief : t.checkin}
          value={times[key]}
          onShift={(minutes) => shift(key, minutes)}
        />
      ))}
      {save.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
    </ProfileBlock>
  );
}

function TimeStepper({
  label,
  value,
  onShift,
}: {
  label: string;
  value: string;
  onShift: (minutes: number) => void;
}) {
  const { colors } = useTheme();
  const step = (minutes: number, icon: React.ReactNode, hint: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${hint}`}
      hitSlop={6}
      onPress={() => onShift(minutes)}
      className="size-10 items-center justify-center rounded-full bg-fg/6"
    >
      {icon}
    </Pressable>
  );
  return (
    <View
      className="flex-row items-center gap-3 py-1"
      accessibilityLabel={`${label} ${value}`}
    >
      <Text className="flex-1 text-base text-fg">{label}</Text>
      {step(-15, <MinusIcon size={18} color={colors.fg} />, "-15 min")}
      <Text className="w-16 text-center font-display text-xl text-fg">
        {value}
      </Text>
      {step(15, <PlusIcon size={18} color={colors.fg} />, "+15 min")}
    </View>
  );
}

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
    <ProfileBlock title={t.settings.appearance}>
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
    <ProfileBlock title={t.settings.language.label}>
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

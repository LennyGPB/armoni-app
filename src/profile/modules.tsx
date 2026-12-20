import * as Haptics from "expo-haptics";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useProfileT } from "@/i18n/profile-messages";
import { useProfileOwnT } from "@/i18n/profile-own-messages";
import { rpcOk } from "@/lib/rpc";
import { MODULE_ROUTES } from "@/modules/cards";
import {
  lookup,
  MODULE_LIST,
  useOnboardingT,
  type ModuleKey,
} from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { GlassSheet } from "@/ui/glass-sheet";
import { PlusIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";

import { fmt, useProfileMutation, type ProfilePage } from "./model";

const hasQuestions = (key: ModuleKey) =>
  MODULE_LIST.some((m) => m.key === key && m.questions.length > 0);

export const moduleSettingsHref = (key: ModuleKey) =>
  `/profile-module/${key}` as Href;

/**
 * Les modules en gouttes : pleines quand ils sont actifs. Toucher un module éteint l'allume
 * (ses questions d'abord, la première fois) ; un module actif ouvre sa feuille.
 */
export function ModulesBlock({ modules }: { modules: ProfilePage["modules"] }) {
  const t = useProfileT().page;
  const own = useProfileOwnT();
  const registry = useOnboardingT().registry;
  const { colors } = useTheme();
  const [picked, setPicked] = useState<ModuleKey | null>(null);
  const toggle = useProfileMutation(
    ({ key, enabled }: { key: ModuleKey; enabled: boolean }) =>
      rpcOk("profile", "toggleModule", key, enabled),
  );
  const nameOf = (key: ModuleKey) => lookup(registry, `${key}.name`) ?? key;
  const active = MODULE_LIST.find((m) => m.key === picked);

  function onPress(key: ModuleKey, enabled: boolean) {
    void Haptics.selectionAsync();
    toggle.reset();
    if (enabled) return setPicked(key);
    const answers = modules.find((m) => m.key === key)?.answers ?? {};
    if (hasQuestions(key) && Object.keys(answers).length === 0)
      return router.push(moduleSettingsHref(key));
    toggle.mutate({ key, enabled: true });
  }

  function leave(href: Href) {
    setPicked(null);
    router.push(href);
  }

  return (
    <View className="gap-5">
      <View className="flex-row items-baseline justify-between px-1">
        <Text
          accessibilityRole="header"
          className="font-display text-xl tracking-tight text-fg"
        >
          {own.modules}
        </Text>
        <Text className="text-sm text-muted">
          {fmt(own.modulesCount, {
            count: modules.filter((m) => m.enabled).length,
            total: MODULE_LIST.length,
          })}
        </Text>
      </View>
      <View className="flex-row flex-wrap" style={{ rowGap: 18 }}>
        {MODULE_LIST.map((module) => {
          const enabled =
            modules.find((m) => m.key === module.key)?.enabled ?? false;
          const name = nameOf(module.key);
          return (
            <Pressable
              key={module.key}
              accessibilityRole="button"
              accessibilityState={{ selected: enabled }}
              accessibilityLabel={
                enabled ? name : fmt(t.toggleModule, { name })
              }
              disabled={toggle.isPending}
              onPress={() => onPress(module.key, enabled)}
              className="items-center gap-1.5 active:opacity-60"
              style={{ width: "20%" }}
            >
              <View>
                <View style={{ opacity: enabled ? 1 : 0.32 }}>
                  <BubbleIcon tone={module.tone} icon={module.icon} size={50} />
                </View>
                {enabled ? null : (
                  <View
                    className="absolute items-center justify-center rounded-full border border-fg/12 bg-bg"
                    style={{ width: 22, height: 22, right: -5, bottom: -3 }}
                  >
                    <PlusIcon
                      size={12}
                      color={colors[module.tone]}
                      strokeWidth={3}
                    />
                  </View>
                )}
              </View>
              <Text
                numberOfLines={1}
                className={`text-center text-[11px] ${enabled ? "font-medium text-fg" : "text-muted"}`}
              >
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <GlassSheet open={picked !== null} onClose={() => setPicked(null)}>
        {active ? (
          <>
            <View className="flex-row items-center gap-4">
              <BubbleIcon tone={active.tone} icon={active.icon} size={56} />
              <View className="flex-1">
                <Text className="font-display text-2xl text-fg">
                  {nameOf(active.key)}
                </Text>
                <Text className="text-sm text-soft">
                  {lookup(registry, `${active.key}.description`)}
                </Text>
              </View>
            </View>
            {toggle.error ? (
              <Text accessibilityRole="alert" className="text-sm text-danger">
                {toggle.error.message === "last_module"
                  ? t.lastModule
                  : t.saveError}
              </Text>
            ) : null}
            <View className="gap-3">
              <Button
                variant="ghost"
                label={own.turnOff}
                loading={toggle.isPending}
                onPress={() =>
                  toggle.mutate(
                    { key: active.key, enabled: false },
                    { onSuccess: () => setPicked(null) },
                  )
                }
              />
              {hasQuestions(active.key) ? (
                <Button
                  variant="secondary"
                  label={own.answers}
                  onPress={() => leave(moduleSettingsHref(active.key))}
                />
              ) : null}
              <LiquidButton
                label={own.open}
                onPress={() => leave(MODULE_ROUTES[active.key])}
              />
            </View>
          </>
        ) : null}
      </GlassSheet>
    </View>
  );
}

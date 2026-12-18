import { router, type Href } from "expo-router";
import { Pressable, Switch, Text, View } from "react-native";

import { useProfileT } from "@/i18n/profile-messages";
import { rpcOk } from "@/lib/rpc";
import {
  lookup,
  MODULE_LIST,
  useOnboardingT,
  type ModuleKey,
} from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { ArrowRightIcon } from "@/ui/icons";

import { ProfileBlock } from "./block";
import { fmt, useProfileMutation, type ProfilePage } from "./model";

const hasQuestions = (key: ModuleKey) =>
  MODULE_LIST.some((m) => m.key === key && m.questions.length > 0);

export const moduleSettingsHref = (key: ModuleKey) =>
  `/profile-module/${key}` as Href;

/**
 * Modules : un interrupteur par module ; toucher un module actif ouvre ses réponses.
 * Première activation d'un module à questions : ses questions d'abord (comme le web).
 */
export function ModulesBlock({ modules }: { modules: ProfilePage["modules"] }) {
  const t = useProfileT().page;
  const registry = useOnboardingT().registry;
  const { colors } = useTheme();
  const toggle = useProfileMutation(
    ({ key, enabled }: { key: ModuleKey; enabled: boolean }) =>
      rpcOk("profile", "toggleModule", key, enabled),
  );

  function onToggle(key: ModuleKey, enabled: boolean) {
    const state = modules.find((m) => m.key === key);
    if (
      enabled &&
      hasQuestions(key) &&
      Object.keys(state?.answers ?? {}).length === 0
    ) {
      router.push(moduleSettingsHref(key));
      return;
    }
    toggle.mutate({ key, enabled });
  }

  return (
    <ProfileBlock title={t.modules} hint={t.modulesHint}>
      {toggle.error?.message === "last_module" ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.lastModule}
        </Text>
      ) : null}
      {MODULE_LIST.map((module) => {
        const enabled =
          modules.find((m) => m.key === module.key)?.enabled ?? false;
        const name = lookup(registry, `${module.key}.name`) ?? module.key;
        const editable = enabled && hasQuestions(module.key);
        return (
          <View key={module.key} className="flex-row items-center gap-3 py-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                editable ? `${name} · ${t.editAnswers}` : name
              }
              disabled={!editable}
              onPress={() => router.push(moduleSettingsHref(module.key))}
              className="flex-1 flex-row items-center gap-3"
            >
              <BubbleIcon tone={module.tone} icon={module.icon} size={34} />
              <Text
                className={`text-base ${enabled ? "text-fg" : "text-muted"}`}
              >
                {name}
              </Text>
              {editable ? (
                <ArrowRightIcon size={16} color={colors.muted} />
              ) : null}
            </Pressable>
            <Switch
              accessibilityLabel={fmt(t.toggleModule, { name })}
              value={enabled}
              disabled={toggle.isPending}
              onValueChange={(next) => onToggle(module.key, next)}
              trackColor={{ true: colors.accent, false: colors.muted }}
              thumbColor="#ffffff"
              ios_backgroundColor={colors.muted}
              // Propriété web (react-native-web) : sinon curseur turquoise par défaut.
              {...{ activeThumbColor: "#ffffff" }}
            />
          </View>
        );
      })}
    </ProfileBlock>
  );
}

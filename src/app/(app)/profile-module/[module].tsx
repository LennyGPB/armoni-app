import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { useProfileT } from "@/i18n/profile-messages";
import { rpcOk } from "@/lib/rpc";
import { ModuleQuestions } from "@/onboarding/module-questions";
import {
  lookup,
  MODULE_KEYS,
  MODULES,
  useOnboardingT,
  type ModuleAnswers,
  type ModuleKey,
} from "@/onboarding/model";
import { useProfile, useProfileMutation } from "@/profile/model";
import { LiquidButton } from "@/ui/liquid-button";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

/** Réponses d'un module (mini-onboarding) : enregistrer les garde et active le module. */
export default function ModuleSettingsScreen() {
  const params = useLocalSearchParams<{ module: string }>();
  const key = MODULE_KEYS.find((k) => k === params.module);
  const t = useProfileT().page;
  const o = useOnboardingT();
  const { data, isPending, refetch } = useProfile();

  if (!key) {
    return (
      <Page backLabel={o.onboarding.back}>
        <Text className="text-base text-muted">{t.saveError}</Text>
      </Page>
    );
  }
  const name = lookup(o.registry, `${key}.name`) ?? key;
  const answers = data?.modules.find((m) => m.key === key)?.answers;

  return answers ? (
    <Form moduleKey={key} title={name} initial={answers} />
  ) : (
    <Page title={name} backLabel={o.onboarding.back}>
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </>
      ) : (
        <LoadError onRetry={() => void refetch()} />
      )}
    </Page>
  );
}

function Form({
  moduleKey,
  title,
  initial,
}: {
  moduleKey: ModuleKey;
  title: string;
  initial: ModuleAnswers;
}) {
  const t = useProfileT().page;
  const o = useOnboardingT();
  const [answers, setAnswers] = useState(initial);
  const save = useProfileMutation(() =>
    rpcOk("profile", "saveModuleSettings", moduleKey, answers),
  );

  return (
    <Page
      title={title}
      backLabel={o.onboarding.back}
      footer={
        <LiquidButton
          label={t.save}
          loading={save.isPending}
          onPress={() =>
            save.mutate(undefined, { onSuccess: () => router.back() })
          }
        />
      }
    >
      {save.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.saveError}
        </Text>
      ) : null}
      <View className="gap-10">
        {MODULES[moduleKey].screens.map((_, screen) => (
          <ModuleQuestions
            key={screen}
            moduleKey={moduleKey}
            screen={screen}
            answers={answers}
            onChange={setAnswers}
          />
        ))}
      </View>
    </Page>
  );
}

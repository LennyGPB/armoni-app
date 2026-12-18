import { router, type Href } from "expo-router";
import { Text, View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { rpcOk } from "@/lib/rpc";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { DumbbellIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";

import { useSportMutation } from "./model";

/** Pas encore de programme : on le génère (ou on crée sa propre séance), l'entité ondule pendant l'attente (jusqu'à ~40 s). */
export function PlanStarter() {
  const t = useSportT();
  const own = useSportSessionT();
  const generate = useSportMutation(() =>
    rpcOk("sport", "generatePlanAction", null),
  );
  const pending = generate.isPending;

  return (
    <Hero
      tone="sport"
      icon={DumbbellIcon}
      title={pending ? t.empty.generating : t.empty.title}
      body={pending ? undefined : t.empty.body}
    >
      {generate.isError && !pending ? (
        <Text
          accessibilityRole="alert"
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {t.empty.failed}
        </Text>
      ) : null}
      {!pending ? (
        <View className="w-full gap-3">
          <LiquidButton
            label={t.empty.cta}
            onPress={() => generate.mutate(undefined)}
          />
          <Button
            label={own.create}
            variant="ghost"
            onPress={() => router.push("/sport/edit" as Href)}
          />
        </View>
      ) : null}
    </Hero>
  );
}

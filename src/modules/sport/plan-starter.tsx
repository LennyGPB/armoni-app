import { router, type Href } from "expo-router";
import { Text, View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { rpcOk } from "@/lib/rpc";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { DumbbellIcon, PlusIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";

import { useSportMutation } from "./model";

/**
 * Pas encore de programme : on le génère (ou on crée sa propre séance), l'entité ondule pendant
 * l'attente (jusqu'à ~40 s). `body` va dans la page, `footer` dans son pied.
 */
export function usePlanStarter() {
  const t = useSportT();
  const own = useSportSessionT();
  const { colors } = useTheme();
  const generate = useSportMutation(() =>
    rpcOk("sport", "generatePlanAction", null),
  );
  const pending = generate.isPending;

  const body = (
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
    </Hero>
  );
  const footer = pending ? null : (
    <View className="gap-3">
      <Button
        label={own.create}
        variant="secondary"
        icon={<PlusIcon size={18} color={colors.fg} />}
        onPress={() => router.push("/sport/edit" as Href)}
      />
      <LiquidButton
        label={t.empty.cta}
        onPress={() => generate.mutate(undefined)}
      />
    </View>
  );
  return { body, footer };
}

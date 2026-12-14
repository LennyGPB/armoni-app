import { Text, View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { rpcOk } from "@/lib/rpc";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { PlusIcon } from "@/ui/icons";

import { useSportMutation } from "./model";

/** Pas encore de programme : on le génère, l'entité ondule pendant l'attente (jusqu'à ~40 s). */
export function PlanStarter() {
  const t = useSportT();
  const { colors } = useTheme();
  const generate = useSportMutation(() =>
    rpcOk("sport", "generatePlanAction", null),
  );
  const pending = generate.isPending;

  return (
    <View className="items-center gap-6 rounded-4xl border border-fg/12 px-6 py-10">
      <Entity size="lg" lively={pending} />
      <View className="items-center gap-2">
        <Text className="text-center font-display text-2xl text-fg">
          {pending ? t.empty.generating : t.empty.title}
        </Text>
        {!pending ? (
          <Text className="text-center text-base leading-6 text-soft">
            {t.empty.body}
          </Text>
        ) : null}
      </View>
      {generate.isError && !pending ? (
        <Text
          accessibilityRole="alert"
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {t.empty.failed}
        </Text>
      ) : null}
      {!pending ? (
        <Button
          label={t.empty.cta}
          onPress={() => generate.mutate(undefined)}
          icon={<PlusIcon size={18} color={colors.onAccent} />}
        />
      ) : null}
    </View>
  );
}

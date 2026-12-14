import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { useSport, type TodaySession } from "@/modules/sport/model";
import { SessionRunner } from "@/modules/sport/session-runner";
import { Backdrop } from "@/ui/backdrop";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

/** Séance du jour (plein écran). */
export default function SessionScreen() {
  const t = useSportT();
  const { data, isPending } = useSport();
  // La séance est figée au démarrage : une fois enregistrée, le rechargement de la vue
  // ne renvoie plus de séance du jour, mais le récapitulatif doit rester affiché.
  const [session, setSession] = useState<TodaySession | null>(null);
  if (!session && data?.session) setSession(data.session);

  if (session)
    return (
      <View className="flex-1 bg-bg">
        <Backdrop />
        <SessionRunner session={session} />
      </View>
    );

  if (isPending)
    return (
      <Page backLabel={t.session.close}>
        <SkeletonCard lines={3} />
        <SkeletonCard lines={2} />
      </Page>
    );

  return (
    <Page backLabel={t.session.close}>
      <View className="items-center gap-6 py-16">
        <Entity size="lg" />
        <Text className="text-center font-display text-xl text-fg">
          {t.session.noSession}
        </Text>
        <Button
          label={t.session.back}
          variant="secondary"
          onPress={() => router.back()}
        />
      </View>
    </Page>
  );
}

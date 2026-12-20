import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { useSportT } from "@/i18n/sport-messages";
import { useProgram, useSport, type TodaySession } from "@/modules/sport/model";
import { SessionRunner } from "@/modules/sport/session-runner";
import { Backdrop } from "@/ui/backdrop";
import { Button } from "@/ui/button";
import { Hero } from "@/ui/hero";
import { DumbbellIcon } from "@/ui/icons";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

/** Séance du jour, ou une autre du programme (`?id=`), en plein écran. */
export default function SessionScreen() {
  const t = useSportT();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const today = useSport();
  const program = useProgram();
  // Celle du jour, même choisie par son nom, garde ses objectifs ajustés.
  const chosen = program.data?.plan?.sessions.find((s) => s.id === id);
  const wanted =
    !id || today.data?.session?.id === id
      ? today.data?.session
      : today.data && chosen
        ? { ...chosen, moved: false, light: false }
        : null;
  const isPending = today.isPending || (Boolean(id) && program.isPending);
  // La séance est figée au démarrage : une fois enregistrée, le rechargement de la vue
  // ne renvoie plus de séance du jour, mais le récapitulatif doit rester affiché.
  const [session, setSession] = useState<TodaySession | null>(null);
  if (!session && wanted) setSession(wanted);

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

  if (!today.data || (id && !program.data))
    return (
      <Page backLabel={t.session.close}>
        <LoadError
          onRetry={() => {
            void today.refetch();
            void program.refetch();
          }}
        />
      </Page>
    );

  return (
    <Page backLabel={t.session.close}>
      <Hero tone="sport" icon={DumbbellIcon} title={t.session.noSession}>
        <Button
          label={t.session.back}
          variant="secondary"
          onPress={() => router.back()}
        />
      </Hero>
    </Page>
  );
}

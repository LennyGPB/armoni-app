import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { api } from "@/lib/api";
import { ONBOARDING_KEY, OnboardingFlow } from "@/onboarding/flow";
import type { OnboardingState } from "@/onboarding/model";
import { Backdrop } from "@/ui/backdrop";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { Skeleton } from "@/ui/skeleton";

export default function OnboardingScreen() {
  const t = useT();
  const { data, isError, refetch, isRefetching } = useQuery({
    queryKey: ONBOARDING_KEY,
    queryFn: () => api<OnboardingState>("/onboarding"),
    // L'état vit ensuite dans l'écran : pas de rechargement en arrière-plan.
    staleTime: Infinity,
  });

  if (data) return <OnboardingFlow initial={data} />;
  if (isError) {
    return (
      <View className="flex-1 items-center justify-center gap-6 bg-bg px-8">
        <Backdrop />
        <Entity size="md" />
        <Button
          label={t.common.retry}
          variant="secondary"
          loading={isRefetching}
          onPress={() => void refetch()}
        />
      </View>
    );
  }
  return <OnboardingSkeleton />;
}

/** Squelette de l'écran : barre de progression, titre, puces. */
function OnboardingSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg px-5" style={{ paddingTop: insets.top + 8 }}>
      <Backdrop />
      <View className="h-12 flex-row items-center gap-3">
        <Skeleton width={44} height={44} radius={22} />
        <Skeleton height={8} radius={4} className="flex-1" width="auto" />
        <Skeleton width={32} height={12} />
      </View>
      <View className="mt-6 gap-3">
        <Skeleton width="75%" height={38} radius={14} />
        <Skeleton width="50%" height={16} />
      </View>
      <View className="mt-8 flex-row flex-wrap gap-2">
        {[96, 72, 120, 84, 104, 68, 90, 112, 76].map((w, i) => (
          <Skeleton key={i} width={w} height={44} radius={22} />
        ))}
      </View>
    </View>
  );
}

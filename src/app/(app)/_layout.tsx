import { Stack } from "expo-router";
import { View } from "react-native";

import { useAuth } from "@/lib/auth";
import { XpFeedback } from "@/progress/xp-feedback";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { Entity } from "@/ui/entity";

export default function AppLayout() {
  const { colors } = useTheme();
  const { me } = useAuth();

  // Profil pas encore chargé : l'entité respire le temps de savoir où aller.
  if (!me) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        <Backdrop />
        <Entity size="lg" lively />
      </View>
    );
  }

  return (
    <View className="flex-1">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "fade",
        }}
      >
        {/* Tant que l'onboarding n'est pas fini, c'est le seul écran accessible. */}
        <Stack.Protected guard={!me.onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={me.onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="profile"
            options={{ animation: "slide_from_right" }}
          />
          <Stack.Screen
            name="profile-module/[module]"
            options={{ animation: "slide_from_right" }}
          />
          {/* Le dump : feuille qui monte du bas (verre dépoli sur iOS). */}
          <Stack.Screen
            name="dump"
            options={{
              presentation: "formSheet",
              sheetAllowedDetents: [0.92],
              sheetGrabberVisible: true,
              sheetCornerRadius: 32,
            }}
          />
          <Stack.Screen
            name="checkin"
            options={{
              presentation: "formSheet",
              sheetAllowedDetents: [0.92],
              sheetGrabberVisible: true,
              sheetCornerRadius: 32,
            }}
          />
        </Stack.Protected>
      </Stack>
      {/* Retours d'XP (+10 XP, passage de niveau), au-dessus de tous les écrans. */}
      {me.onboarded ? <XpFeedback /> : null}
    </View>
  );
}

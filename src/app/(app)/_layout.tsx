import { Stack } from "expo-router";
import { View } from "react-native";

import { useAuth } from "@/lib/auth";
import { Reminders } from "@/notifications/reminders";
import { XpFeedback } from "@/progress/xp-feedback";
import { MODULES, type ModuleKey } from "@/onboarding/model";
import type { ModuleTone } from "@/theme/palette";
import { ModuleTheme, useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { Entity } from "@/ui/entity";
import { StageClock } from "@/ui/motion";

/** Écrans réservés aux comptes onboardés (à compléter à chaque nouvel écran de `(app)`). */
const GUARDED = [
  "review",
  "dumps",
  "brain/[conversationId]",
  "routines/index",
  "routines/[habitId]",
  "reading/index",
  "reading/[bookId]",
  "budget/index",
  "budget/more",
  "budget/month/[month]",
  "budget/category/[category]",
  "sport/index",
  "sport/program",
  "sport/history",
  "sport/session",
  "sport/edit",
  "food/index",
  "food/shopping",
  "food/favorites",
  "food/recipe/[mealId]",
  "food/cook/[mealId]",
  "travel/index",
  "travel/new",
  "travel/edit",
  "travel/[tripId]",
] as const;

/** Dossier d'un module → sa couleur. */
const TONES: Record<string, ModuleTone> = {
  routines: "routine",
  reading: "read",
  budget: "budget",
  sport: "sport",
  food: "food",
  travel: "trip",
};

function toneOf(route: { name: string; params?: object }) {
  const [folder] = route.name.split("/");
  if (folder !== "profile-module") return TONES[folder];
  const { module } = (route.params ?? {}) as { module?: string };
  return MODULES[module as ModuleKey]?.tone;
}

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
        screenLayout={({ route, children }) => (
          <StageClock>
            <ModuleTheme tone={toneOf(route)}>{children}</ModuleTheme>
          </StageClock>
        )}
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
          {/* Le dump : feuille du bas (`ui/sheet-screen.tsx`). */}
          <Stack.Screen
            name="dump"
            options={{
              presentation: "transparentModal",
              contentStyle: { backgroundColor: "transparent" },
            }}
          />
          <Stack.Screen
            name="checkin"
            options={{
              presentation: "transparentModal",
              contentStyle: { backgroundColor: "transparent" },
            }}
          />
          {/* Tous les autres écrans, déclarés ici pour rester derrière la garde
              (un écran non déclaré resterait accessible pendant l'onboarding). */}
          {GUARDED.map((name) => (
            <Stack.Screen key={name} name={name} />
          ))}
        </Stack.Protected>
      </Stack>
      {/* Retours d'XP (+10 XP, passage de niveau), au-dessus de tous les écrans. */}
      {me.onboarded ? <XpFeedback /> : null}
      {me.onboarded ? <Reminders /> : null}
    </View>
  );
}

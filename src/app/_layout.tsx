import "@/global.css";
import "@/theme/interop";

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";
import {
  Outfit_400Regular,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from "@expo-google-fonts/outfit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useLocale } from "@/i18n";
import { ApiError } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeRoot, useTheme } from "@/theme/theme";
import { StageClock } from "@/ui/motion";
import { Splash } from "@/ui/splash";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Outfit_400Regular,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });
  // Cache partagé : données affichées tout de suite, rafraîchies en arrière-plan.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 10 * 60_000,
            // On ne réessaie pas une erreur d'accès ou de validation : seulement le réseau / le serveur.
            retry: (count, error) =>
              count < 2 &&
              (!(error instanceof ApiError) ||
                error.status === 0 ||
                error.status >= 500),
          },
        },
      }),
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeRoot>
            <AuthProvider>
              <RootStack ready={fontsLoaded} />
            </AuthProvider>
          </ThemeRoot>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootStack({ ready }: { ready: boolean }) {
  const { status, me } = useAuth();
  const { scheme, colors } = useTheme();
  // Changer de langue remonte la navigation : tous les textes suivent sans recharger l'app.
  const locale = useLocale();
  const loaded = ready && status !== "loading";

  // L'ouverture couvre l'app jusqu'au profil : au lancement, puis après une connexion.
  const waiting = status === "signedIn" && !me;
  const [splash, setSplash] = useState<"cold" | "arrival" | null>("cold");
  if (waiting && !splash) setSplash("arrival");
  const closeSplash = useCallback(() => setSplash(null), []);

  if (!loaded) return null;
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack
        key={locale}
        screenLayout={({ children }) => <StageClock>{children}</StageClock>}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "fade",
        }}
      >
        <Stack.Protected guard={status === "signedIn"}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={status === "signedOut"}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
      {splash ? (
        <Splash
          key={splash}
          cold={splash === "cold"}
          ready={!waiting}
          onDone={closeSplash}
        />
      ) : null}
    </>
  );
}

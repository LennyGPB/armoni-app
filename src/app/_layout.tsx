import "@/global.css";
import "@/theme/interop";

import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Outfit_400Regular } from "@expo-google-fonts/outfit/400Regular";
import { Outfit_600SemiBold } from "@expo-google-fonts/outfit/600SemiBold";
import { Outfit_700Bold } from "@expo-google-fonts/outfit/700Bold";
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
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
  const [fontsLoaded, fontError] = useFonts({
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

  // De retour dans l'app : les écrans ouverts se rechargent s'ils datent (ex. la veille).
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      focusManager.setFocused(state === "active"),
    );
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeRoot>
            <AuthProvider>
              <RootStack ready={fontsLoaded || fontError !== null} />
            </AuthProvider>
          </ThemeRoot>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootStack({ ready }: { ready: boolean }) {
  const { status, me, meFailed, retryMe, signOut } = useAuth();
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
          failed={waiting && meFailed}
          onRetry={retryMe}
          onLeave={() => void signOut()}
          onDone={closeSplash}
        />
      ) : null}
    </>
  );
}

import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as AppleAuthentication from "expo-apple-authentication";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { googleIdToken } from "@/auth/google";
import { deviceLocale, deviceTimeZone } from "@/i18n";
import { cancelReminders } from "@/notifications/schedule";
import { drawWidget } from "@/widget";
import {
  api,
  ApiError,
  clearTokens,
  getRefreshToken,
  hasStoredSession,
  startSession,
  setSessionLostHandler,
  type TokenPair,
} from "./api";
import { PREF_KEYS, removePref } from "./prefs";

export type Me = {
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
  locale: "fr" | "en";
  theme: "system" | "light" | "dark";
  timeZone: string | null;
  onboarded: boolean;
};

type Status = "loading" | "signedOut" | "signedIn";

type AuthValue = {
  status: Status;
  me: Me | undefined;
  /** Le profil n'a pas pu être chargé au lancement (hors connexion, serveur en panne). */
  meFailed: boolean;
  retryMe: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signInWithApple: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Efface le compte et toutes ses données, puis revient à la connexion. */
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export const ME_KEY = ["me"] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    setSessionLostHandler(() => {
      void cancelReminders();
      drawWidget({ status: "signedOut" });
      queryClient.clear();
      setStatus("signedOut");
    });
    void hasStoredSession()
      .catch(() => false) // trousseau illisible : on repart de la connexion
      .then((stored) => setStatus(stored ? "signedIn" : "signedOut"));
  }, [queryClient]);

  const {
    data: me,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ME_KEY,
    queryFn: () => api<Me>("/me"),
    enabled: status === "signedIn",
    staleTime: 60_000,
  });

  const meFailed = isError && !me && !isFetching;

  // La langue de l'app fait foi : l'IA doit écrire dans la même (compte Google ou Apple : « fr »).
  const serverLocale = me?.locale;
  useEffect(() => {
    if (!serverLocale || serverLocale === deviceLocale) return;
    void api("/me", { method: "PATCH", body: { locale: deviceLocale } }).catch(
      () => undefined,
    );
  }, [serverLocale]);

  const start = useCallback(
    async (tokens: TokenPair) => {
      await startSession(tokens);
      queryClient.clear();
      setStatus("signedIn");
    },
    [queryClient],
  );

  const end = useCallback(async () => {
    await cancelReminders();
    await clearTokens();
    drawWidget({ status: "signedOut" });
    queryClient.clear();
    setStatus("signedOut");
  }, [queryClient]);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      me,
      meFailed,
      retryMe: () => void refetch(),
      signIn: async (email, password) =>
        start(
          await api<TokenPair>("/auth/sign-in", {
            method: "POST",
            auth: false,
            body: { email, password },
          }),
        ),
      signUp: async (email, password) =>
        start(
          await api<TokenPair>("/auth/sign-up", {
            method: "POST",
            auth: false,
            body: {
              email,
              password,
              locale: deviceLocale,
              timeZone: deviceTimeZone,
            },
          }),
        ),
      signInWithApple: async () => {
        if (!(await AppleAuthentication.isAvailableAsync()))
          throw new ApiError(501, "apple_not_configured");
        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
        });
        if (!credential.identityToken) throw new ApiError(401, "unknown");
        const name = [
          credential.fullName?.givenName,
          credential.fullName?.familyName,
        ]
          .filter(Boolean)
          .join(" ");
        await start(
          await api<TokenPair>("/auth/apple", {
            method: "POST",
            auth: false,
            body: {
              idToken: credential.identityToken,
              ...(name ? { name } : {}),
            },
          }),
        );
      },
      signInWithGoogle: async () => {
        const idToken = await googleIdToken();
        if (!idToken) return;
        await start(
          await api<TokenPair>("/auth/google", {
            method: "POST",
            auth: false,
            body: { idToken },
          }),
        );
      },
      signOut: async () => {
        // D'abord sur le téléphone : sortir marche aussi sans réseau.
        const refreshToken = await getRefreshToken().catch(() => null);
        await end();
        if (refreshToken)
          void api("/auth/sign-out", {
            method: "POST",
            auth: false,
            body: { refreshToken },
          }).catch(() => undefined);
      },
      deleteAccount: async () => {
        await api("/me", { method: "DELETE" });
        removePref(PREF_KEYS.lastEmail);
        await end();
      },
    }),
    [status, me, meFailed, refetch, start, end],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth hors de AuthProvider");
  return value;
}

/** Code d'erreur lisible par l'écran (clé de `auth.errors`). */
export function authErrorCode(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return "network";
    if (error.status === 429) return "rate_limited";
    return error.code;
  }
  // Annulation de la feuille Apple par l'utilisateur : pas une erreur à afficher.
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "ERR_REQUEST_CANCELED"
  )
    return "canceled";
  return "unknown";
}

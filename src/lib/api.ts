import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Client HTTP de l'API Armoni.
 * - Jeton d'accès en mémoire seulement ; refresh token dans le trousseau (SecureStore).
 * - Sur 401 : un seul rafraîchissement à la fois, puis la requête est rejouée une fois.
 * - Délai maximum par requête, erreurs typées (code lisible par l'app).
 */
const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");
const REFRESH_KEY = "armoni.refreshToken";
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export type TokenPair = {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
};

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
/** Appelé quand la session est perdue (refresh refusé) : l'app revient à l'écran de connexion. */
let onSessionLost: (() => void) | null = null;

export function setSessionLostHandler(handler: () => void) {
  onSessionLost = handler;
}

/** Trousseau natif ; sur le web (aperçu de développement uniquement), stockage de session du navigateur. */
const store = {
  get: (key: string) =>
    Platform.OS === "web"
      ? Promise.resolve(globalThis.sessionStorage?.getItem(key) ?? null)
      : SecureStore.getItemAsync(key),
  set: (key: string, value: string) =>
    Platform.OS === "web"
      ? Promise.resolve(globalThis.sessionStorage?.setItem(key, value))
      : SecureStore.setItemAsync(key, value, {
          keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
        }),
  remove: (key: string) =>
    Platform.OS === "web"
      ? Promise.resolve(globalThis.sessionStorage?.removeItem(key))
      : SecureStore.deleteItemAsync(key),
};

export async function saveTokens(tokens: TokenPair) {
  accessToken = tokens.accessToken;
  await store.set(REFRESH_KEY, tokens.refreshToken);
}

export async function clearTokens() {
  accessToken = null;
  await store.remove(REFRESH_KEY);
}

export async function hasStoredSession() {
  return (await store.get(REFRESH_KEY)) !== null;
}

export async function getRefreshToken() {
  return store.get(REFRESH_KEY);
}

async function rawFetch(
  path: string,
  init: RequestInit & { auth?: boolean; timeout?: number } = {},
) {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    init.timeout ?? TIMEOUT_MS,
  );
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body) headers["Content-Type"] = "application/json";
  if (init.auth !== false && accessToken)
    headers.Authorization = `Bearer ${accessToken}`;
  try {
    return await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "network");
  } finally {
    clearTimeout(timer);
  }
}

async function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = await store.get(REFRESH_KEY);
    if (!refreshToken) return false;
    const response = await rawFetch("/auth/refresh", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ refreshToken }),
    }).catch(() => null);
    if (!response) return false; // réseau : on garde la session, on réessaiera
    if (!response.ok) {
      await clearTokens();
      onSessionLost?.();
      return false;
    }
    await saveTokens((await response.json()) as TokenPair);
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function toError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as {
    message?: unknown;
  } | null;
  if (response.status === 429) return new ApiError(429, "rate_limited");
  const code = typeof body?.message === "string" ? body.message : "unknown";
  return new ApiError(response.status, code);
}

export async function api<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
    auth?: boolean;
    /** Délai max (ms) : plus long pour les appels IA. */
    timeout?: number;
  } = {},
): Promise<T> {
  const init = {
    method: options.method ?? "GET",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    auth: options.auth,
    timeout: options.timeout,
  };
  // Pas encore de jeton d'accès (démarrage) : on en obtient un avant la requête.
  if (options.auth !== false && !accessToken) await refreshSession();
  let response = await rawFetch(path, init);
  if (
    response.status === 401 &&
    options.auth !== false &&
    (await refreshSession())
  ) {
    response = await rawFetch(path, init);
  }
  if (!response.ok) throw await toError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

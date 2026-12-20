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
/** Change à chaque connexion ou déconnexion : un rafraîchissement parti avant n'écrit plus rien. */
let epoch = 0;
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

/** Nouvelle session (connexion). */
export async function startSession(tokens: TokenPair) {
  epoch++;
  await saveTokens(tokens);
}

async function saveTokens(tokens: TokenPair) {
  accessToken = tokens.accessToken;
  await store.set(REFRESH_KEY, tokens.refreshToken);
}

export async function clearTokens() {
  epoch++;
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
    const response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    // Le corps est lu sous le même délai : une réponse interrompue ne bloque pas l'app.
    const text = await response.text();
    return { ok: response.ok, status: response.status, text };
  } catch {
    throw new ApiError(0, "network");
  } finally {
    clearTimeout(timer);
  }
}

async function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    const started = epoch;
    const refreshToken = await store.get(REFRESH_KEY);
    if (!refreshToken) return false;
    const response = await rawFetch("/auth/refresh", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ refreshToken }),
    });
    if (epoch !== started) return false; // déconnexion (ou autre compte) entre-temps
    if (response.status === 401 || response.status === 400) {
      await clearTokens();
      onSessionLost?.();
      return false;
    }
    // Panne du serveur ou trop de demandes : la session reste valable, on réessaiera.
    if (!response.ok) throw toError(response);
    await saveTokens(JSON.parse(response.text) as TokenPair);
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

type RawResponse = Awaited<ReturnType<typeof rawFetch>>;

function toError(response: RawResponse): ApiError {
  let body: { message?: unknown } | null = null;
  try {
    body = JSON.parse(response.text) as { message?: unknown } | null;
  } catch {
    // Réponse sans JSON (proxy, panne) : code générique.
  }
  const code = typeof body?.message === "string" ? body.message : "unknown";
  // Le limiteur de l'API répond une phrase ; nos propres plafonds, un code (`quota`…).
  if (response.status === 429 && !/^[a-z_]+$/.test(code))
    return new ApiError(429, "rate_limited");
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
  if (!response.ok) throw toError(response);
  if (response.status === 204 || response.text === "") return undefined as T;
  return JSON.parse(response.text) as T;
}

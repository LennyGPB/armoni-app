import { useQuery } from "@tanstack/react-query";
import type { Href } from "expo-router";
import { useEffect, useState } from "react";

import { deviceLocale } from "@/i18n";
import type { BrainMessages } from "@/i18n/brain-messages";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { rpc } from "@/lib/rpc";

/** Miroir de armoni-api/src/brain (dataset.ts, tools.ts, suggestions.ts). */
export type DocKind = keyof BrainMessages["brain"]["kinds"];

export type BrainSource = {
  ref: string;
  kind: DocKind;
  title: string;
  day: string | null;
  href: string | null;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: BrainSource[];
  actions: { instruction: string }[];
};

export type Suggestion =
  | {
      key:
        | "budgetWeek"
        | "spentRestaurants"
        | "workoutsMonth"
        | "tonight"
        | "thirtyMinutes"
        | "recentNotes"
        | "whatToRead"
        | "whenRead";
    }
  | { key: "habitStreak"; habit: string }
  | { key: "nextBook"; book: string }
  | { key: "tripPrep"; trip: string };

export type BrainPage = {
  suggestions: Suggestion[];
  remaining: number;
  conversations: {
    id: string;
    title: string;
    updatedAt: string;
    messages: number;
  }[];
  memory: { dumps: number; notes: number; quotes: number };
};

export type Conversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
  remaining: number;
};

export type BrainHit = {
  id: string;
  kind: DocKind;
  title: string;
  day: string | null;
  href: string | null;
};

export type DumpEntry = {
  id: string;
  input: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "FAILED";
  createdAt: string;
  proposed: number;
  items: { id: string; title: string; module: string }[];
};

export const BRAIN_KEY = ["brain"] as const;

export function useBrainPage() {
  return useQuery({
    queryKey: BRAIN_KEY,
    queryFn: () => api<BrainPage>("/views/brain"),
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: [...BRAIN_KEY, id],
    queryFn: () =>
      api<Conversation>(`/views/brain/${encodeURIComponent(id ?? "")}`),
    enabled: id !== null,
    staleTime: Infinity,
  });
}

export function useDumps() {
  return useQuery({
    queryKey: ["dumps"],
    queryFn: () => api<{ dumps: DumpEntry[] }>("/views/dumps"),
  });
}

/** Une question : la réponse arrive d'un bloc (jusqu'à ~40 s quand le cerveau calcule). */
export const askBrain = (conversationId: string | null, question: string) =>
  api<{ conversationId: string; message: ChatMessage }>("/brain/ask", {
    method: "POST",
    body: { conversationId, question },
    timeout: 70_000,
  });

/** Recherche instantanée, sans IA, pendant la saisie (≥ 2 caractères, 250 ms de pause). */
export function useInstantSearch(query: string) {
  const clean = query.trim();
  const [hits, setHits] = useState<{ query: string; items: BrainHit[] } | null>(
    null,
  );
  useEffect(() => {
    if (clean.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const items = await rpc<BrainHit[]>(
        "brainSearch",
        "searchBrainAction",
        clean,
      ).catch(() => []);
      if (!cancelled) setHits({ query: clean, items });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [clean]);
  return clean.length >= 2 && hits ? hits.items : null;
}

const ROUTES = [
  "/reading",
  "/routines",
  "/budget",
  "/food",
  "/sport",
  "/travel",
  "/mental",
  "/sleep",
  "/pets",
  "/couple",
  "/dumps",
];

/** Liens des sources (chemins du web) → écrans de l'app ; null s'il n'y a pas d'écran. */
export function appHref(href: string | null): Href | null {
  if (!href) return null;
  if (href === "/") return "/";
  if (href.startsWith("/dumps")) return "/dumps";
  return ROUTES.some((route) => href === route || href.startsWith(`${route}/`))
    ? (href as Href)
    : null;
}

export function suggestionText(
  t: BrainMessages["brain"]["suggestions"],
  s: Suggestion,
) {
  switch (s.key) {
    case "habitStreak":
      return fmt(t.habitStreak, { habit: s.habit });
    case "nextBook":
      return fmt(t.nextBook, { book: s.book });
    case "tripPrep":
      return fmt(t.tripPrep, { trip: s.trip });
    default:
      return t[s.key];
  }
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

/** Erreur d'API → clé de message (comme le web). */
export function errorKey(code: string): keyof BrainMessages["brain"]["errors"] {
  if (code === "quota") return "quota";
  if (code === "not_found") return "notFound";
  if (code === "network" || code === "timeout_client") return "network";
  if (code === "overloaded" || code === "rate_limited" || code === "timeout")
    return "overloaded";
  return "generic";
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deviceLocale } from "@/i18n";
import { HOME_KEY } from "@/home/model";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { rpc } from "@/lib/rpc";

/** Miroir de armoni-api/src/modules/reading (types, queries) et de views/reading. */
export const READING_STATUSES = [
  "TO_READ",
  "READING",
  "READ",
  "ABANDONED",
] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number];
export type RecoCategory = "GOAL" | "WORK" | "PLEASURE";
export const NOTE_KINDS = ["QUOTE", "THOUGHT"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

/** Libellés des types de note (fluid-web : dump.noteKinds). */
export const NOTE_KIND_LABELS: Record<
  typeof deviceLocale,
  Record<NoteKind, string>
> = {
  fr: { QUOTE: "Citation", THOUGHT: "Réflexion" },
  en: { QUOTE: "Quote", THOUGHT: "Thought" },
};

export type BookView = {
  id: string;
  title: string;
  author: string | null;
  coverUrl: string | null;
  pageCount: number | null;
};

export type LibraryEntry = BookView & {
  userBookId: string;
  coverColor: string | null;
  status: ReadingStatus;
  progress: number;
  progressPages: number | null;
  rating: number | null;
  eveningsLeft: number | null;
};

export type Recommendation = {
  id: string;
  category: RecoCategory;
  reason: string;
  book: BookView;
};

export type ReadingPage = {
  library: LibraryEntry[];
  recos: Recommendation[];
  /** Les 7 derniers jours, aujourd'hui compris (absent : API pas à jour). */
  week?: { day: string; read: boolean }[];
};

export type BookNote = {
  id: string;
  kind: NoteKind;
  content: string;
  page: number | null;
  createdAt: string;
};

export type BookPage = {
  book: {
    id: string;
    title: string;
    authors: string[];
    coverUrl: string | null;
    pageCount: number | null;
    publishedYear: number | null;
    description: string | null;
  };
  userBook: {
    status: ReadingStatus;
    rating: number | null;
    progressPages: number | null;
  } | null;
  coverColor: string | null;
  progress: number;
  eveningsLeft: number | null;
  community: { average: number; count: number } | null;
  notes: BookNote[];
  sessions: { id: string; date: string; pages: number | null }[];
};

export type CatalogSuggestion = {
  key: string;
  title: string;
  author: string | null;
  cover: string | null;
};

export type ActionResult = { ok: boolean; error?: string };

export const READING_KEY = ["reading"] as const;

export function useReading() {
  return useQuery({
    queryKey: READING_KEY,
    queryFn: () => api<ReadingPage>("/views/reading"),
  });
}

export function useBook(id: string) {
  return useQuery({
    queryKey: [...READING_KEY, id],
    queryFn: () => api<BookPage>(`/views/reading/${id}`),
  });
}

/** Appelle une action du module ; lève si `{ ok: false }`. */
export async function readingAction(
  action: string,
  ...args: unknown[]
): Promise<ActionResult> {
  const result = await rpc<ActionResult>("reading", action, ...args);
  if (!result.ok) throw new Error(result.error ?? "invalid");
  return result;
}

/** Après une écriture : la bibliothèque, les fiches, l'accueil et les cartes se rechargent. */
export function useReadingMutation<V>(request: (vars: V) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: READING_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
}

/** Commence un livre (il passe « En cours ») ; déjà lu, il repart de zéro. */
export function useStartReading() {
  return useReadingMutation(
    ({ bookId, again }: { bookId: string; again: boolean }) =>
      again
        ? readingAction("updateProgress", { bookId, page: null, percent: 0 })
        : readingAction("setReadingStatus", { bookId, status: "READING" }),
  );
}

export const searchCatalog = (query: string) =>
  rpc<CatalogSuggestion[]>("reading", "searchCatalog", query);

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

/** Résumé éditeur (Markdown simple côté API) → texte brut. */
export const plainText = (text: string) => text.replace(/\*+/g, "");

export function formatDate(iso: string, style: "long" | "short" = "long") {
  return new Intl.DateTimeFormat(deviceLocale, {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    ...(style === "long" ? { weekday: "long" as const } : {}),
  }).format(new Date(iso));
}

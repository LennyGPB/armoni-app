import { useMutation, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { rpc, rpcOk } from "@/lib/rpc";

import { useLifeMutation } from "../life";

/** Miroir de armoni-api/src/modules/couple (service, actions, ideas). */
export const DATE_KINDS = ["anniversary", "birthday", "other"] as const;
export type DateKind = (typeof DATE_KINDS)[number];
export const WISH_KINDS = ["outing", "gift"] as const;
export type WishKind = (typeof WISH_KINDS)[number];
export const IDEA_MOODS = ["calm", "fun", "new", "home"] as const;
export type IdeaMood = (typeof IDEA_MOODS)[number];

export type ImportantDate = {
  id: string;
  title: string;
  kind: DateKind;
  date: string;
  yearly: boolean;
  /** Prochaine fois. */
  next: string;
  inDays: number;
  /** Années fêtées ce jour-là, si l'année de départ est connue. */
  years: number | null;
};
export type Wish = {
  id: string;
  text: string;
  detail: string | null;
  kind: WishKind;
  plannedOn: string | null;
  inDays: number | null;
  done: boolean;
};
export type CouplePage = {
  today: string;
  partner: string | null;
  /** Courses et repas à deux. Absents d'une API plus ancienne. */
  shared?: boolean;
  invite?: { code: string; expiresAt: string } | null;
  dates: ImportantDate[];
  planned: Wish[];
  outings: Wish[];
  gifts: Wish[];
  done: Wish[];
};
export type OutingIdea = { title: string; detail: string };

const KEY = ["couple"] as const;

export const useCouple = () =>
  useQuery({
    queryKey: KEY,
    queryFn: () => api<CouplePage>("/views/couple"),
    // Invitation envoyée : la page change toute seule quand l'autre accepte.
    refetchInterval: (query) => (query.state.data?.invite ? 8000 : false),
  });

type DateInput = Pick<ImportantDate, "title" | "kind" | "date" | "yearly">;
export const useSaveDate = () =>
  useLifeMutation<CouplePage, { id: string | null; date: DateInput }>(
    KEY,
    ({ id, date }) => rpcOk("couple", "saveDateAction", date, id),
  );
export const useDeleteDate = () =>
  useLifeMutation<CouplePage, string>(KEY, (id) =>
    rpcOk("couple", "deleteDateAction", id),
  );

type WishInput = Pick<Wish, "text" | "detail" | "kind" | "plannedOn">;
export const useSaveWish = () =>
  useLifeMutation<CouplePage, { id: string | null; wish: WishInput }>(
    KEY,
    ({ id, wish }) => rpcOk("couple", "saveWishAction", wish, id),
  );
export const useDeleteWish = () =>
  useLifeMutation<CouplePage, string>(KEY, (id) =>
    rpcOk("couple", "deleteWishAction", id),
  );
export const useWishDone = () =>
  useLifeMutation<CouplePage, { id: string; done: boolean }>(
    KEY,
    ({ id, done }) => rpcOk("couple", "setWishDoneAction", id, done),
    (page, { id, done }) => {
      const mark = (list: Wish[]) =>
        list.map((w) => (w.id === id ? { ...w, done } : w));
      return {
        ...page,
        planned: mark(page.planned),
        outings: mark(page.outings),
        gifts: mark(page.gifts),
      };
    },
  );

export const useIdeas = () =>
  useMutation({
    // Vide : trop de demandes d'affilée, ou l'IA n'a rien trouvé.
    mutationFn: (mood: IdeaMood | null) =>
      rpc<OutingIdea[]>("couple", "suggestOutingsAction", mood),
  });

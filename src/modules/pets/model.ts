import { useQuery } from "@tanstack/react-query";

import { deviceLocale } from "@/i18n";
import { LIFE_MESSAGES } from "@/i18n/life-messages";
import { api } from "@/lib/api";
import { rpcOk } from "@/lib/rpc";
import {
  BirdIcon,
  CatIcon,
  CrossIcon,
  FishIcon,
  HeartIcon,
  PawIcon,
  PillIcon,
  RabbitIcon,
  ScissorsIcon,
  ShieldIcon,
  SyringeIcon,
  type IconComponent,
} from "@/ui/icons";

import { useLifeMutation } from "../life";

/** Miroir de armoni-api/src/modules/pets (care, service, actions). */
export const SPECIES = [
  "dog",
  "cat",
  "rabbit",
  "bird",
  "fish",
  "other",
] as const;
export type Species = (typeof SPECIES)[number];
export const SPECIES_ICONS: Record<Species, IconComponent> = {
  dog: PawIcon,
  cat: CatIcon,
  rabbit: RabbitIcon,
  bird: BirdIcon,
  fish: FishIcon,
  other: HeartIcon,
};

export const CARE_KINDS = [
  "vaccine",
  "vet",
  "deworm",
  "flea",
  "grooming",
  "other",
] as const;
export type CareKind = (typeof CARE_KINDS)[number];
export const CARE_ICONS: Record<CareKind, IconComponent> = {
  vaccine: SyringeIcon,
  vet: CrossIcon,
  deworm: PillIcon,
  flea: ShieldIcon,
  grooming: ScissorsIcon,
  other: HeartIcon,
};
/** Rythme proposé ; le vétérinaire a le dernier mot. */
export const DEFAULT_REPEAT: Record<CareKind, number | null> = {
  vaccine: 12,
  vet: null,
  deworm: 3,
  flea: 1,
  grooming: null,
  other: null,
};

export type Care = {
  id: string;
  kind: CareKind;
  title: string | null;
  day: string;
  time: string | null;
  repeatMonths: number | null;
  done: boolean;
  inDays: number;
};
export type Pet = {
  id: string;
  name: string;
  species: Species;
  birthDate: string | null;
  mealsPerDay: number;
  /** Repas donnés aujourd'hui (0 = premier). */
  fed: number[];
  weights: { day: string; grams: number }[];
  upcoming: Care[];
  done: Care[];
};
export type PetsPage = {
  today: string;
  pets: Pet[];
  first: { name: string | null; species: string | null };
};

export const careTitle = (care: Pick<Care, "kind" | "title">) =>
  care.title ?? LIFE_MESSAGES[deviceLocale].care[care.kind];

/** 12400 → « 12,4 kg », 800 → « 800 g ». */
export const formatWeight = (grams: number) =>
  grams < 1000
    ? `${grams} g`
    : `${new Intl.NumberFormat(deviceLocale, { maximumFractionDigits: 1 }).format(grams / 1000)} kg`;

const KEY = ["pets"] as const;

export const usePets = () =>
  useQuery({ queryKey: KEY, queryFn: () => api<PetsPage>("/views/pets") });

const patchPet = (page: PetsPage, id: string, change: (pet: Pet) => Pet) => ({
  ...page,
  pets: page.pets.map((pet) => (pet.id === id ? change(pet) : pet)),
});

type PetInput = Pick<Pet, "name" | "species" | "birthDate" | "mealsPerDay">;
export const useSavePet = () =>
  useLifeMutation<PetsPage, { id: string | null; pet: PetInput }>(
    KEY,
    ({ id, pet }) => rpcOk("pets", "savePetAction", pet, id),
  );

export const useDeletePet = () =>
  useLifeMutation<PetsPage, string>(KEY, (id) =>
    rpcOk("pets", "deletePetAction", id),
  );

export const useFeed = () =>
  useLifeMutation<PetsPage, { id: string; slot: number; fed: boolean }>(
    KEY,
    ({ id, slot, fed }) => rpcOk("pets", "feedPetAction", id, slot, fed),
    (page, { id, slot, fed }) =>
      patchPet(page, id, (pet) => ({
        ...pet,
        fed: fed
          ? [...new Set([...pet.fed, slot])]
          : pet.fed.filter((s) => s !== slot),
      })),
  );

export const useWeigh = () =>
  useLifeMutation<PetsPage, { id: string; grams: number }>(
    KEY,
    ({ id, grams }) => rpcOk("pets", "weighPetAction", id, grams),
    (page, { id, grams }) =>
      patchPet(page, id, (pet) => ({
        ...pet,
        weights: [
          ...pet.weights.filter((w) => w.day !== page.today),
          { day: page.today, grams },
        ],
      })),
  );

type CareInput = {
  kind: CareKind;
  title: string | null;
  date: string;
  time: string | null;
  repeatMonths: number | null;
};
export const useSaveCare = () =>
  useLifeMutation<
    PetsPage,
    { petId: string; careId: string | null; care: CareInput }
  >(KEY, ({ petId, careId, care }) =>
    rpcOk("pets", "saveCareAction", petId, care, careId),
  );

export const useCareDone = () =>
  useLifeMutation<PetsPage, { id: string; done: boolean }>(
    KEY,
    ({ id, done }) => rpcOk("pets", "setCareDoneAction", id, done),
    (page, { id, done }) => ({
      ...page,
      pets: page.pets.map((pet) => ({
        ...pet,
        upcoming: pet.upcoming.map((c) => (c.id === id ? { ...c, done } : c)),
      })),
    }),
  );

export const useDeleteCare = () =>
  useLifeMutation<PetsPage, string>(KEY, (id) =>
    rpcOk("pets", "deleteCareAction", id),
  );

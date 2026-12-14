import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { HOME_KEY } from "@/home/model";
import { deviceLocale } from "@/i18n";
import { CARDS_KEY } from "@/modules/cards";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { rpcOk } from "@/lib/rpc";
import type {
  ModuleAnswers,
  ModuleKey,
  OnboardingState,
  ToneKey,
} from "@/onboarding/model";
import type { AccentKey } from "@/theme/palette";

/** Réponse de GET /views/profile (armoni-api/src/views/profile.views.ts). */
export type ProfileSections = {
  identity: OnboardingState["identity"];
  aspirations: string[];
  interests: string[];
  rhythm: OnboardingState["rhythm"];
  tone: ToneKey;
};

export type ProfileSection = keyof ProfileSections;

export type ProfileField =
  "identity" | "aspirations" | "interests" | "chronotype" | "dailyTime";

export type ProfilePage = {
  email: string | null;
  startTitle: string | null;
  aiSummary: string | null;
  sections: ProfileSections;
  modules: { key: ModuleKey; enabled: boolean; answers: ModuleAnswers }[];
  suggestions: {
    id: string;
    field: ProfileField;
    value: string;
    reason: string;
  }[];
  briefTime: string;
  checkinTime: string;
  timeZone: string;
  level: number;
  accent: AccentKey;
  accents: { key: AccentKey; level: number; unlocked: boolean }[];
};

export const PROFILE_KEY = ["profile"] as const;

export function useProfile() {
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () => api<ProfilePage>("/views/profile"),
  });
}

/** Après une écriture : le profil, l'accueil et les cartes des modules se rechargent. */
export function useProfileMutation<V>(request: (vars: V) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: PROFILE_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: CARDS_KEY });
    },
  });
}

/** Ce qu'attend `updateProfileSection` pour chaque section (mêmes schémas que l'onboarding). */
export function sectionPayload(
  section: ProfileSection,
  values: ProfileSections,
): unknown {
  switch (section) {
    case "identity":
      return values.identity;
    case "aspirations":
      return { aspirations: values.aspirations };
    case "interests":
      return { interests: values.interests };
    case "rhythm":
      return { rhythm: values.rhythm };
    case "tone":
      return { tone: values.tone };
  }
}

export const saveSection = (section: ProfileSection, values: ProfileSections) =>
  rpcOk(
    "profile",
    "updateProfileSection",
    section,
    sectionPayload(section, values),
  );

/** « 08:00 » ± minutes, sur 24 h. */
export function shiftTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export const fmt = (
  template: string,
  values: Record<string, string | number> = {},
) => formatIcu(template, values, deviceLocale);

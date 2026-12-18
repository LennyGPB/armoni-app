import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/lib/api";
import { MODULES, useOnboardingT, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { GlassSheet } from "@/ui/glass-sheet";
import { PlusIcon } from "@/ui/icons";

import { icu, useDumpT, type ModuleSuggestion } from "./model";

/**
 * Une partie du message relève d'un module éteint : une ligne par module, qui ouvre
 * une feuille pour l'activer. Une fois activé, `onEnabled` relance le rangement.
 */
export function ModuleOffers({
  suggestions,
  onEnabled,
}: {
  suggestions: ModuleSuggestion[];
  onEnabled: () => void;
}) {
  const t = useDumpT();
  const registry = useOnboardingT().registry;
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [openKey, setOpenKey] = useState<ModuleKey | null>(null);

  const enable = useMutation({
    mutationFn: (key: ModuleKey) =>
      api(`/me/modules/${key}`, { method: "PUT", body: { enabled: true } }),
    onSuccess: () => {
      setOpenKey(null);
      void queryClient.invalidateQueries();
      onEnabled();
    },
  });

  return (
    <View className="gap-3">
      {suggestions.map((suggestion) => {
        const def = MODULES[suggestion.module];
        const name = t.moduleNames[suggestion.module];
        return (
          <Pressable
            key={suggestion.module}
            accessibilityRole="button"
            accessibilityLabel={icu(t.moduleOffer.open, { name })}
            onPress={() => {
              enable.reset();
              setOpenKey(suggestion.module);
            }}
            className="flex-row items-center gap-3.5 rounded-4xl border border-fg/12 py-3 pl-3.5 pr-3 active:opacity-80"
          >
            <BubbleIcon tone={def.tone} icon={def.icon} size={44} />
            <View className="flex-1 gap-0.5">
              <Text numberOfLines={2} className="text-sm text-soft">
                « {suggestion.excerpt} »
              </Text>
              <Text className="font-display text-base text-fg">
                {icu(t.moduleOffer.belongs, { name })}
              </Text>
            </View>
            <View className="h-9 w-9 items-center justify-center rounded-full bg-accent">
              <PlusIcon size={18} color={colors.onAccent} />
            </View>
          </Pressable>
        );
      })}

      <GlassSheet
        open={openKey !== null}
        onClose={() => !enable.isPending && setOpenKey(null)}
      >
        {openKey ? (
          <>
            <View className="items-center gap-4 py-2">
              <BubbleIcon
                tone={MODULES[openKey].tone}
                icon={MODULES[openKey].icon}
                size={88}
              />
              <Text className="font-display text-2xl text-fg">
                {t.moduleNames[openKey]}
              </Text>
              <Text className="text-center text-base text-soft">
                {registry[openKey].description}
              </Text>
              <Text className="text-center text-sm text-muted">
                {t.moduleOffer.hint}
              </Text>
              {enable.isError ? (
                <Text className="text-sm text-danger">
                  {t.moduleOffer.error}
                </Text>
              ) : null}
            </View>
            <Button
              label={t.moduleOffer.enable}
              loading={enable.isPending}
              onPress={() => enable.mutate(openKey)}
            />
            <Button
              label={t.moduleOffer.later}
              variant="ghost"
              disabled={enable.isPending}
              onPress={() => setOpenKey(null)}
            />
          </>
        ) : null}
      </GlassSheet>
    </View>
  );
}

import * as Haptics from "expo-haptics";
import { Text, View } from "react-native";

import { useWorkoutDone } from "@/home/model";
import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { DropCheck } from "@/ui/drop-check";
import { LiquidButton } from "@/ui/liquid-button";

/**
 * La séance se fait hors de l'app : ici, on dit seulement qu'elle est faite (et on peut se
 * reprendre). `done` : déjà cochée aujourd'hui.
 */
export function SessionDone({ id, done }: { id: string; done: boolean }) {
  const t = useSportT();
  const own = useSportSessionT();
  const { colors } = useTheme();
  const toggle = useWorkoutDone();
  return (
    <View className="gap-3">
      {toggle.isError ? (
        <Text
          accessibilityRole="alert"
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {t.session.error}
        </Text>
      ) : null}
      {done ? (
        <View className="flex-row items-center gap-3 rounded-full border border-fg/12 bg-bg py-2.5 pl-4 pr-2">
          <DropCheck checked size={36} color={colors.sport} />
          <Text className="flex-1 font-display text-lg text-fg">
            {t.card.done}
          </Text>
          <Button
            variant="ghost"
            label={own.undo}
            loading={toggle.isPending}
            onPress={() => toggle.mutate({ id, done: false })}
          />
        </View>
      ) : (
        <LiquidButton
          label={own.did}
          loading={toggle.isPending}
          onPress={() => {
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            );
            toggle.mutate({ id, done: true });
          }}
        />
      )}
    </View>
  );
}

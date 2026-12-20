import * as Haptics from "expo-haptics";
import { Text, View } from "react-native";

import { Button } from "./button";
import { DropCheck } from "./drop-check";
import { LiquidButton } from "./liquid-button";

/**
 * Pied d'une chose à faire hors de l'app (séance, habitude) : « C'est fait », puis la coche et
 * de quoi se reprendre.
 */
export function DoneBar({
  done,
  color,
  action,
  doneLabel,
  undoLabel,
  error,
  loading,
  onToggle,
}: {
  done: boolean;
  color: string;
  action: string;
  doneLabel: string;
  undoLabel: string;
  /** Message si le dernier essai a échoué. */
  error?: string | null;
  loading?: boolean;
  onToggle: (done: boolean) => void;
}) {
  return (
    <View className="gap-3">
      {error ? (
        <Text
          accessibilityRole="alert"
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </Text>
      ) : null}
      {done ? (
        <View className="flex-row items-center gap-3 rounded-full border border-fg/12 bg-bg py-2.5 pl-4 pr-2">
          <DropCheck checked size={36} color={color} />
          <Text className="flex-1 font-display text-lg text-fg">
            {doneLabel}
          </Text>
          <Button
            variant="ghost"
            label={undoLabel}
            loading={loading}
            onPress={() => onToggle(false)}
          />
        </View>
      ) : (
        <LiquidButton
          label={action}
          loading={loading}
          onPress={() => {
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            );
            onToggle(true);
          }}
        />
      )}
    </View>
  );
}

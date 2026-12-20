import { Text, View } from "react-native";

import { useT } from "@/i18n";

import { Button } from "./button";

/** Un écran qui n'a rien pu charger : le message et « Réessayer ». */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useT().common;
  return (
    <View className="gap-4">
      <Text accessibilityRole="alert" className="text-base text-muted">
        {t.error}
      </Text>
      <Button label={t.retry} variant="secondary" onPress={onRetry} />
    </View>
  );
}

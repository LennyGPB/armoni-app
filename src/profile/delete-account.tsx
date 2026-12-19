import { useState } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";

import { useNotificationsT } from "@/i18n/notifications-messages";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { GlassSheet } from "@/ui/glass-sheet";

/** Suppression du compte : discrète dans le profil, confirmée dans une feuille. */
export function DeleteAccount() {
  const t = useNotificationsT().remove;
  const { colors } = useTheme();
  const { deleteAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setFailed(false);
    setPending(true);
    try {
      await deleteAccount();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={() => {
          setFailed(false);
          setOpen(true);
        }}
        className="min-h-11 justify-center self-start"
      >
        <Text className="text-sm text-danger">{t.action}</Text>
      </Pressable>
      <GlassSheet open={open} onClose={() => (pending ? null : setOpen(false))}>
        <Text className="font-display text-2xl text-fg">{t.title}</Text>
        <Text className="text-base text-soft">{t.body}</Text>
        {failed ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {t.error}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: pending, disabled: pending }}
          disabled={pending}
          onPress={() => void confirm()}
          className="h-14 items-center justify-center rounded-full bg-danger/10"
        >
          {pending ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <Text className="text-base font-medium text-danger">
              {t.confirm}
            </Text>
          )}
        </Pressable>
        <Button
          variant="secondary"
          label={t.keep}
          disabled={pending}
          onPress={() => setOpen(false)}
        />
      </GlassSheet>
    </>
  );
}

import { Linking, Switch, Text, View } from "react-native";

import { useNotificationsT } from "@/i18n/notifications-messages";
import type { ModuleKey } from "@/onboarding/model";
import { ProfileBlock } from "@/profile/block";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BellIcon } from "@/ui/icons";

import { REMINDER_KINDS, type ReminderKind } from "./plan";
import { setReminderPref, useReminderPrefs } from "./prefs";
import { scheduleReminders, supported, usePermission } from "./schedule";

/** Rappels propres à un module : cachés quand il est désactivé. */
const MODULE_OF: Partial<Record<ReminderKind, ModuleKey>> = {
  trips: "TRAVEL",
  workout: "SPORT",
};

/** Réglages : un interrupteur par notification, ou le bouton pour les activer. */
export function NotificationsBlock({ modules }: { modules: ModuleKey[] }) {
  const t = useNotificationsT().settings;
  const { colors } = useTheme();
  const prefs = useReminderPrefs();
  const { permission, request } = usePermission();
  if (!supported || permission === null) return null;

  if (permission !== "granted")
    return (
      <ProfileBlock title={t.title} icon={BellIcon} hint={t.off}>
        <Button
          variant="secondary"
          label={permission === "ask" ? t.enable : t.open}
          onPress={() => {
            if (permission === "denied") void Linking.openSettings();
            else void request().then(scheduleReminders);
          }}
        />
      </ProfileBlock>
    );

  return (
    <ProfileBlock title={t.title} icon={BellIcon}>
      {REMINDER_KINDS.filter((kind) => {
        const module = MODULE_OF[kind];
        return !module || modules.includes(module);
      }).map((kind) => (
        <View key={kind} className="flex-row items-center gap-3">
          <View className="flex-1">
            <Text className="text-base text-fg">{t[kind]}</Text>
            {kind === "workout" ? (
              <Text className="text-sm text-muted">{t.workoutHint}</Text>
            ) : null}
          </View>
          <Switch
            accessibilityLabel={t[kind]}
            value={prefs[kind]}
            onValueChange={(next) => {
              setReminderPref(kind, next);
              void scheduleReminders();
            }}
            trackColor={{ true: colors.accent, false: colors.muted }}
            thumbColor="#ffffff"
            ios_backgroundColor={colors.muted}
          />
        </View>
      ))}
    </ProfileBlock>
  );
}

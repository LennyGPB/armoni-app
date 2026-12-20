import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useProfileT } from "@/i18n/profile-messages";
import { useProfileOwnT } from "@/i18n/profile-own-messages";
import { widgetMessages } from "@/i18n/widget-messages";
import { useAuth } from "@/lib/auth";
import { NotificationsBlock } from "@/notifications/block";
import { supported, usePermission } from "@/notifications/schedule";
import { useOnboardingT } from "@/onboarding/model";
import { DayBlock } from "@/profile/day";
import { DeleteAccount } from "@/profile/delete-account";
import { useProfile, type ProfilePage } from "@/profile/model";
import { ModulesBlock } from "@/profile/modules";
import { SuggestionsBlock, YouBlock } from "@/profile/sections";
import { AppearanceBlock, RegionBlock } from "@/profile/settings";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { GlassSheet } from "@/ui/glass-sheet";
import {
  ArrowRightIcon,
  BellIcon,
  GlobeIcon,
  ListIcon,
  PaletteIcon,
  SunIcon,
  type IconComponent,
} from "@/ui/icons";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { pinWidget, widgetAvailable } from "@/widget";

/**
 * Le profil en une page : toi (gouttes à toucher), tes modules, puis les réglages, une ligne
 * chacun avec sa valeur ; le détail s'ouvre dans une feuille. Lecture : GET /views/profile.
 */
export default function ProfileScreen() {
  const t = useProfileT().page;
  const back = useOnboardingT().onboarding.back;
  const { data, isPending, refetch, isRefetching } = useProfile();
  const { setAccent } = useTheme();

  // L'accent enregistré côté serveur fait foi (autre appareil, version web).
  const accent = data?.accent;
  useEffect(() => {
    if (accent) setAccent(accent);
  }, [accent, setAccent]);

  return (
    <Page
      title={t.title}
      backLabel={back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {data ? (
        <Animated.View
          entering={FadeInDown.duration(300)}
          className="gap-10 pt-2"
        >
          <YouBlock data={data} />
          {data.suggestions.length > 0 ? (
            <SuggestionsBlock suggestions={data.suggestions} />
          ) : null}
          <ModulesBlock modules={data.modules} />
          <Settings data={data} />
        </Animated.View>
      ) : isPending ? (
        <>
          <SkeletonCard lines={5} />
          <SkeletonCard lines={4} />
        </>
      ) : (
        <LoadError onRetry={() => void refetch()} />
      )}
      {/* Toujours là, même si le profil ne charge pas. */}
      <Account />
    </Page>
  );
}

/** Le téléphone demande où le poser ; s'il ne sait pas faire, on dit comment. */
async function addWidget() {
  const t = widgetMessages();
  if (!(await pinWidget())) Alert.alert(t.setting, t.manual);
}

type Setting = "day" | "reminders" | "appearance" | "language" | "widget";

function Settings({ data }: { data: ProfilePage }) {
  const t = useProfileT();
  const own = useProfileOwnT();
  const { colors, mode } = useTheme();
  const { permission } = usePermission();
  const [open, setOpen] = useState<Setting | null>(null);

  const rows: {
    key: Setting;
    icon: IconComponent;
    label: string;
    value: string;
  }[] = [
    {
      key: "day",
      icon: SunIcon,
      label: own.day,
      value: `${data.briefTime} · ${data.checkinTime}`,
    },
    ...(supported && permission !== null
      ? [
          {
            key: "reminders" as const,
            icon: BellIcon,
            label: own.reminders,
            value:
              permission === "granted" ? own.remindersOn : own.remindersOff,
          },
        ]
      : []),
    {
      key: "appearance",
      icon: PaletteIcon,
      label: t.settings.appearance,
      value: t.settings.theme[mode],
    },
    {
      key: "language",
      icon: GlobeIcon,
      label: t.settings.language.label,
      value: t.settings.language[deviceLocale],
    },
    ...(widgetAvailable
      ? [
          {
            key: "widget" as const,
            icon: ListIcon,
            label: widgetMessages().setting,
            value: widgetMessages().add,
          },
        ]
      : []),
  ];

  return (
    <View className="gap-4">
      <Text
        accessibilityRole="header"
        className="px-1 font-display text-xl tracking-tight text-fg"
      >
        {own.settings}
      </Text>
      <View className="rounded-4xl border border-fg/12 px-4 py-2">
        {rows.map(({ key, icon, label, value }) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${value}`}
            // Le widget : c'est le téléphone qui demande où le poser.
            onPress={() => (key === "widget" ? void addWidget() : setOpen(key))}
            className="h-16 flex-row items-center gap-3.5 active:opacity-60"
          >
            <BubbleIcon tone="entity" icon={icon} size={40} />
            <Text
              numberOfLines={1}
              className="flex-1 font-medium text-base text-fg"
            >
              {label}
            </Text>
            <Text className="text-sm text-muted">{value}</Text>
            <ArrowRightIcon size={16} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      <GlassSheet open={open !== null} onClose={() => setOpen(null)}>
        {open === "day" ? (
          <DayBlock
            initial={{
              briefTime: data.briefTime,
              checkinTime: data.checkinTime,
            }}
          />
        ) : open === "reminders" ? (
          <NotificationsBlock
            modules={data.modules.filter((m) => m.enabled).map((m) => m.key)}
          />
        ) : open === "appearance" ? (
          <AppearanceBlock accents={data.accents} />
        ) : open === "language" ? (
          <RegionBlock timeZone={data.timeZone} />
        ) : null}
      </GlassSheet>
    </View>
  );
}

function Account() {
  const t = useProfileT().page;
  const { me, signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  return (
    <View className="gap-3 pt-4">
      <Button
        variant="secondary"
        label={t.signOut}
        loading={leaving}
        onPress={() => {
          setLeaving(true);
          void signOut();
        }}
      />
      <View className="items-center">
        {me?.email ? (
          <Text className="text-sm text-muted">{me.email}</Text>
        ) : null}
        <View className="items-center">
          <DeleteAccount />
        </View>
      </View>
    </View>
  );
}

import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useProfileT } from "@/i18n/profile-messages";
import { useProfileOwnT } from "@/i18n/profile-own-messages";
import { useAuth } from "@/lib/auth";
import { NotificationsBlock } from "@/notifications/block";
import { keywords } from "@/onboarding/keywords";
import { useOnboardingT } from "@/onboarding/model";
import { LinkedBadges } from "@/onboarding/reveal-parts";
import { ProfileBlock } from "@/profile/block";
import { DayBlock } from "@/profile/day";
import { DeleteAccount } from "@/profile/delete-account";
import { fmt, useProfile, type ProfilePage } from "@/profile/model";
import { ModulesBlock } from "@/profile/modules";
import {
  PortraitBlock,
  SectionsBlock,
  SuggestionsBlock,
} from "@/profile/sections";
import { AppearanceBlock, RegionBlock } from "@/profile/settings";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { ChipGroup } from "@/ui/chips";
import { UserIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

type Tab = "you" | "settings";

/**
 * Le profil en deux onglets : « Toi » (qui tu es, tes modules) et « Réglages » (ta journée,
 * rappels, apparence, langue, compte). Lecture : GET /views/profile.
 */
export default function ProfileScreen() {
  const t = useProfileT().page;
  const own = useProfileOwnT();
  const app = useT();
  const back = useOnboardingT().onboarding.back;
  const { data, isPending, refetch, isRefetching } = useProfile();
  const [tab, setTab] = useState<Tab>("you");

  return (
    <Page
      title={t.title}
      backLabel={back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      <ChipGroup
        linked
        options={[
          { value: "you", label: own.you },
          { value: "settings", label: own.settings },
        ]}
        value={[tab]}
        onChange={([next]) => {
          if (next) setTab(next as Tab);
        }}
      />
      {data ? (
        <Animated.View
          key={tab}
          entering={FadeInDown.duration(300)}
          className="gap-6"
        >
          {tab === "you" ? <You data={data} /> : <Settings data={data} />}
        </Animated.View>
      ) : isPending ? (
        <>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={5} />
        </>
      ) : (
        <View className="gap-3">
          <Text className="text-base text-muted">{app.common.error}</Text>
          <Button
            label={app.common.retry}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      )}
      {/* Toujours là, même si le profil ne charge pas. */}
      {tab === "settings" ? <Account /> : null}
    </Page>
  );
}

function You({ data }: { data: ProfilePage }) {
  const own = useProfileOwnT();
  const words = data.aiSummary ? keywords(data.aiSummary) : [];
  return (
    <>
      <View className="items-center gap-3 pt-2">
        <BubbleIcon tone="entity" icon={UserIcon} size={116} lively />
        {data.startTitle ? (
          <Text className="text-center font-display text-[28px] leading-9 tracking-tight text-fg">
            {data.startTitle}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.push("/progress")}
          className="rounded-full bg-accent/10 px-4 py-2 active:opacity-60"
        >
          <Text className="font-semibold text-sm text-accent">
            {fmt(own.level, { level: data.level })}
          </Text>
        </Pressable>
      </View>
      {words.length > 0 ? <LinkedBadges words={words} delay={150} /> : null}
      {data.suggestions.length > 0 ? (
        <SuggestionsBlock suggestions={data.suggestions} />
      ) : null}
      <PortraitBlock aiSummary={data.aiSummary} />
      <SectionsBlock initial={data.sections} />
      <ModulesBlock modules={data.modules} />
    </>
  );
}

function Settings({ data }: { data: ProfilePage }) {
  return (
    <>
      <DayBlock
        initial={{ briefTime: data.briefTime, checkinTime: data.checkinTime }}
      />
      <NotificationsBlock
        modules={data.modules.filter((m) => m.enabled).map((m) => m.key)}
      />
      <AppearanceBlock accents={data.accents} serverAccent={data.accent} />
      <RegionBlock timeZone={data.timeZone} />
    </>
  );
}

function Account() {
  const t = useProfileT().page;
  const { me, signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  return (
    <ProfileBlock title={t.account} icon={UserIcon}>
      {me?.email ? (
        <Text className="text-sm text-soft">
          {fmt(t.signedInAs, { email: me.email })}
        </Text>
      ) : null}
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
        <DeleteAccount />
      </View>
    </ProfileBlock>
  );
}

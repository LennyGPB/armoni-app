import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useProfileT } from "@/i18n/profile-messages";
import { useAuth } from "@/lib/auth";
import { NotificationsBlock } from "@/notifications/block";
import { useOnboardingT } from "@/onboarding/model";
import { ProfileBlock } from "@/profile/block";
import { DeleteAccount } from "@/profile/delete-account";
import { fmt, useProfile } from "@/profile/model";
import { ModulesBlock } from "@/profile/modules";
import {
  PortraitBlock,
  SectionsBlock,
  SuggestionsBlock,
} from "@/profile/sections";
import {
  AppearanceBlock,
  DailyTimesBlock,
  RegionBlock,
} from "@/profile/settings";
import { Button } from "@/ui/button";
import { BubbleIcon } from "@/ui/bubble-icon";
import { UserIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";

/**
 * Profil & réglages : portrait, suggestions, qui tu es, modules, rendez-vous du jour,
 * apparence, langue et fuseau, compte. Lecture : GET /views/profile.
 */
export default function ProfileScreen() {
  const t = useProfileT().page;
  const app = useT();
  const back = useOnboardingT().onboarding.back;
  const { me, signOut } = useAuth();
  const { data, isPending, isError, refetch, isRefetching } = useProfile();

  return (
    <Page
      title={t.title}
      backLabel={back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      {/* En-tête (comme le web) : l'entité et le titre de départ. */}
      <View className="flex-row items-center gap-5">
        <BubbleIcon tone="entity" icon={UserIcon} size={84} lively />
        <View className="flex-1 gap-1">
          {data?.startTitle ? (
            <Text className="font-display text-[26px] leading-8 tracking-tight text-accent">
              {data.startTitle}
            </Text>
          ) : null}
        </View>
      </View>
      {isPending ? (
        <>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={5} />
          <SkeletonCard lines={3} />
        </>
      ) : isError ? (
        <View className="items-start gap-3">
          <Text className="text-base text-muted">{app.common.error}</Text>
          <Button
            label={app.common.retry}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-10">
          <PortraitBlock aiSummary={data.aiSummary} />
          {data.suggestions.length > 0 ? (
            <SuggestionsBlock suggestions={data.suggestions} />
          ) : null}
          <SectionsBlock initial={data.sections} />
          <ModulesBlock modules={data.modules} />
          <DailyTimesBlock
            key={`${data.briefTime}-${data.checkinTime}`}
            initial={{
              briefTime: data.briefTime,
              checkinTime: data.checkinTime,
            }}
          />
          <NotificationsBlock
            modules={data.modules.filter((m) => m.enabled).map((m) => m.key)}
          />
          <AppearanceBlock accents={data.accents} serverAccent={data.accent} />
          <RegionBlock timeZone={data.timeZone} />
          <ProfileBlock title={t.account}>
            {me?.email ? (
              <Text className="text-sm text-soft">
                {fmt(t.signedInAs, { email: me.email })}
              </Text>
            ) : null}
            <Button
              variant="secondary"
              label={t.signOut}
              onPress={() => void signOut()}
              className="self-start"
            />
            <DeleteAccount />
          </ProfileBlock>
        </Animated.View>
      )}
    </Page>
  );
}

import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useProfileT } from "@/i18n/profile-messages";
import { useAuth } from "@/lib/auth";
import { useOnboardingT } from "@/onboarding/model";
import { useProfile } from "@/profile/model";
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
import { Entity } from "@/ui/entity";
import { Page } from "@/ui/page";
import { Block } from "@/ui/screen";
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
        <Animated.View entering={FadeInDown.duration(300)} className="gap-4">
          {data.startTitle ? (
            <View className="flex-row items-center gap-3">
              <Entity size="sm" />
              <Text className="flex-1 font-display text-lg text-accent">
                {data.startTitle}
              </Text>
            </View>
          ) : null}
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
          <AppearanceBlock accents={data.accents} serverAccent={data.accent} />
          <RegionBlock timeZone={data.timeZone} />
          <Block title={t.account}>
            {me?.email ? (
              <Text className="text-base text-soft">{me.email}</Text>
            ) : null}
            <Button
              variant="secondary"
              label={t.signOut}
              onPress={() => void signOut()}
            />
          </Block>
        </Animated.View>
      )}
    </Page>
  );
}

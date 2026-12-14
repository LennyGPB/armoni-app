import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useAuth } from "@/lib/auth";
import { Block, Screen } from "@/ui/screen";
import { Skeleton, SkeletonCard } from "@/ui/skeleton";

function greeting(t: ReturnType<typeof useT>) {
  const hour = new Date().getHours();
  return hour < 12
    ? t.home.morning
    : hour < 18
      ? t.home.afternoon
      : t.home.evening;
}

/** Accueil : salutation, puis le programme du jour (phase 4). Skeleton tant que le profil charge. */
export default function HomeScreen() {
  const t = useT();
  const { me } = useAuth();
  const firstName = me?.name?.split(" ")[0];

  return (
    <Screen title={t.tabs.home}>
      {me ? (
        <Animated.View entering={FadeInDown.duration(350)} className="gap-1">
          <Text className="font-display text-3xl tracking-tight text-fg">
            {greeting(t)}
            {firstName ? `, ${firstName}` : ""}
          </Text>
          <Text className="text-base text-muted">
            {new Date().toLocaleDateString(me.locale, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </Text>
        </Animated.View>
      ) : (
        <View className="gap-2">
          <Skeleton width="70%" height={32} />
          <Skeleton width="40%" height={16} />
        </View>
      )}
      {me ? (
        <Animated.View entering={FadeInDown.delay(80).duration(350)}>
          <Block title={t.home.today}>
            <Text className="text-base leading-6 text-soft">{t.home.soon}</Text>
          </Block>
        </Animated.View>
      ) : (
        <SkeletonCard lines={3} />
      )}
    </Screen>
  );
}

import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { ArrowRightIcon } from "@/ui/icons";
import { Block } from "@/ui/screen";
import { Skeleton } from "@/ui/skeleton";

export default function ProfileScreen() {
  const t = useT();
  const { colors } = useTheme();
  const { me, signOut } = useAuth();
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 gap-6 px-5 pt-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retour"
          hitSlop={10}
          onPress={() => router.back()}
          className="size-10 items-center justify-center"
        >
          <View style={{ transform: [{ rotate: "180deg" }] }}>
            <ArrowRightIcon color={colors.fg} />
          </View>
        </Pressable>
        <Text
          accessibilityRole="header"
          className="font-display text-3xl text-fg"
        >
          {t.profile.title}
        </Text>
        <Block>
          {me ? (
            <Text className="text-base text-soft">{me.email}</Text>
          ) : (
            <Skeleton width="60%" />
          )}
        </Block>
        <Button
          variant="secondary"
          label={t.profile.signOut}
          onPress={() => void signOut()}
        />
      </View>
    </SafeAreaView>
  );
}

import * as Haptics from "expo-haptics";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";

import { linkMessages } from "@/i18n/link-messages";
import { formatDay } from "@/modules/life";
import type { ModuleTone } from "@/theme/palette";
import { BubbleIcon } from "@/ui/bubble-icon";
import {
  FoodIcon,
  GiftIcon,
  MoonIcon,
  PlaneIcon,
  type IconComponent,
} from "@/ui/icons";

import { fmt, useAnswerLink, type HomeLink } from "./model";

const LOOK: Record<
  HomeLink["kind"],
  { tone: ModuleTone; icon: IconComponent }
> = {
  SLEEP: { tone: "sleep", icon: MoonIcon },
  OUTING: { tone: "food", icon: FoodIcon },
  TRIP: { tone: "trip", icon: PlaneIcon },
  GIFT: { tone: "couple", icon: GiftIcon },
};

function texts(link: HomeLink) {
  const t = linkMessages();
  switch (link.kind) {
    case "SLEEP":
      return { title: t.SLEEP.title, body: fmt(t.SLEEP.body, link) };
    case "OUTING":
      return { title: t.OUTING.title, body: fmt(t.OUTING.body, link) };
    case "TRIP":
      return {
        title: fmt(t.TRIP.title, { title: link.title }),
        body: fmt(t.TRIP.body, { date: formatDay(link.to) }),
      };
    case "GIFT":
      return {
        title: fmt(t.GIFT.title, { title: link.title, days: link.inDays }),
        body: link.gift
          ? fmt(t.GIFT.bodyGift, { gift: link.gift })
          : t.GIFT.body,
      };
  }
}

/** Une proposition par jour au plus, d'un module à l'autre : oui ou non, en une touche. */
export function LinkCard({ link }: { link: HomeLink }) {
  const t = linkMessages();
  const answer = useAnswerLink();
  const { tone, icon } = LOOK[link.kind];
  const { title, body } = texts(link);
  const reply = (accepted: boolean) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    answer.mutate({ id: link.id, accepted });
  };
  return (
    <Animated.View
      entering={FadeInDown.duration(350)}
      exiting={FadeOut.duration(180)}
    >
      <View className="gap-4 rounded-4xl border border-fg/12 p-5">
        <View className="flex-row items-center gap-3.5">
          <BubbleIcon tone={tone} icon={icon} size={44} />
          <View className="flex-1 gap-0.5">
            <Text
              numberOfLines={2}
              className="font-display text-lg leading-6 tracking-tight text-fg"
            >
              {title}
            </Text>
            <Text className="text-base leading-6 text-soft">{body}</Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={answer.isPending}
            onPress={() => reply(true)}
            className="h-11 justify-center rounded-full bg-accent px-5 active:opacity-80"
          >
            <Text className="text-sm font-semibold text-on-accent">
              {t[link.kind].yes}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={answer.isPending}
            onPress={() => reply(false)}
            className="h-11 justify-center rounded-full px-4 active:opacity-60"
          >
            <Text className="text-sm font-semibold text-soft">{t.no}</Text>
          </Pressable>
        </View>
        {answer.isError ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {t.error}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { HOME_KEY } from "@/home/model";
import { deviceLocale } from "@/i18n";
import { useModuleCardsT } from "@/i18n/module-cards-messages";
import { api } from "@/lib/api";
import { formatIcu } from "@/lib/icu";
import { MODULES, useOnboardingT, type ModuleKey } from "@/onboarding/model";
import { ModuleTheme, useTheme } from "@/theme/theme";
import { BubbleIcon, mix } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { Droplets } from "@/ui/droplets";
import { GlassSheet } from "@/ui/glass-sheet";
import { PlusIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { Logo } from "@/ui/logo";
import { Thread } from "@/ui/threads";

import { CARDS_KEY, TILE_HEIGHT, TILE_WIDTH, TileSlider } from "./cards";

/** Le temps de voir le module rejoindre le logo avant que la feuille se ferme. */
const CELEBRATE = 1100;

/** Modules pas encore choisis : des tuiles à faire glisser ; un toucher ouvre la confirmation. */
export function Discover({ modules }: { modules: ModuleKey[] }) {
  const t = useModuleCardsT().modules;
  const [picked, setPicked] = useState<ModuleKey | null>(null);
  return (
    <>
      {modules.length > 0 ? (
        <View className="mt-4 gap-4">
          <Text className="font-display text-xl tracking-tight text-fg">
            {t.discover}
          </Text>
          <TileSlider>
            {modules.map((key) => (
              <DiscoverTile
                key={key}
                moduleKey={key}
                onPress={() => setPicked(key)}
              />
            ))}
          </TileSlider>
        </View>
      ) : null}
      {/* Hors du flux : `ModuleTheme` pose une vue, la feuille n'occupe aucune place. */}
      <View style={{ position: "absolute" }}>
        <ModuleTheme tone={picked ? MODULES[picked].tone : undefined}>
          {picked ? (
            <AddSheet
              key={picked}
              moduleKey={picked}
              onClose={() => setPicked(null)}
            />
          ) : null}
        </ModuleTheme>
      </View>
    </>
  );
}

function DiscoverTile({
  moduleKey,
  onPress,
}: {
  moduleKey: ModuleKey;
  onPress: () => void;
}) {
  const t = useModuleCardsT().modules;
  const { name, description } = useOnboardingT().registry[moduleKey];
  const { colors } = useTheme();
  const def = MODULES[moduleKey];
  const tone = colors[def.tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatIcu(t.enable, { name }, deviceLocale)}. ${description}`}
      onPress={onPress}
      className="justify-between overflow-hidden rounded-4xl p-4 active:opacity-80"
      style={{
        width: TILE_WIDTH,
        height: TILE_HEIGHT,
        borderWidth: 1,
        borderColor: `${tone}55`,
      }}
    >
      <View className="flex-row items-center justify-between">
        <BubbleIcon tone={def.tone} icon={def.icon} size={44} />
        <PlusIcon size={20} color={tone} />
      </View>
      <View className="gap-0.5">
        <Text
          numberOfLines={1}
          className="font-semibold text-sm"
          style={{ color: tone }}
        >
          {name}
        </Text>
        <Text numberOfLines={3} className="text-xs leading-4 text-soft">
          {description}
        </Text>
      </View>
    </Pressable>
  );
}

/** La confirmation : le module, au bout de son fil, prêt à rejoindre le logo. */
function AddSheet({
  moduleKey,
  onClose,
}: {
  moduleKey: ModuleKey;
  onClose: () => void;
}) {
  const t = useModuleCardsT().modules;
  const { name, description } = useOnboardingT().registry[moduleKey];
  const client = useQueryClient();
  const add = useMutation({
    mutationFn: () =>
      api(`/me/modules/${moduleKey}`, {
        method: "PUT",
        body: { enabled: true },
      }),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: CARDS_KEY });
    },
  });
  const added = add.isSuccess;
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(onClose, CELEBRATE);
    return () => clearTimeout(timer);
  }, [added, onClose]);

  return (
    <GlassSheet open onClose={() => (add.isPending ? null : onClose())}>
      <JoinScene moduleKey={moduleKey} joined={added} />
      <View className="items-center gap-2 pb-2">
        <Text className="text-center font-display text-3xl tracking-tight text-fg">
          {formatIcu(added ? t.enabled : t.addTitle, { name }, deviceLocale)}
        </Text>
        <Text className="text-center text-base text-soft">{description}</Text>
        {add.isError ? (
          <Text
            accessibilityRole="alert"
            className="text-center text-sm text-danger"
          >
            {t.error}
          </Text>
        ) : null}
      </View>
      <View className="gap-3">
        <Button
          variant="ghost"
          label={t.later}
          disabled={add.isPending || added}
          onPress={onClose}
        />
        <LiquidButton
          label={t.add}
          loading={add.isPending}
          disabled={added}
          onPress={() => add.mutate()}
        />
      </View>
    </GlassSheet>
  );
}

const W = 280;
const H = 136;
const LOGO = { x: 48, y: 72, size: 88 };
const DROP = { x: 222, y: 64, size: 104 };

function JoinScene({
  moduleKey,
  joined,
}: {
  moduleKey: ModuleKey;
  joined: boolean;
}) {
  const { colors } = useTheme();
  const def = MODULES[moduleKey];
  const tone = colors[def.tone];
  // Ajouté : la couleur coule jusqu'au logo, qui l'avale.
  const gulp = useSharedValue(0);
  useEffect(() => {
    if (!joined) return;
    gulp.set(
      withSequence(
        withTiming(0, { duration: 320 }),
        withTiming(1, { duration: 150 }),
        withSpring(0, { damping: 7, stiffness: 150 }),
      ),
    );
  }, [joined, gulp]);
  const body = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + gulp.get() * 0.12 }],
  }));
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: W, height: H, alignSelf: "center" }}
    >
      <Svg
        width={W}
        height={H}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        <Thread
          from={LOGO}
          to={DROP}
          color={mix(colors.bg, tone, 0.3)}
          width={8}
          bend={14}
        />
        {joined ? (
          <Thread from={DROP} to={LOGO} color={tone} width={9} bend={-14} />
        ) : null}
      </Svg>
      <View
        style={{
          position: "absolute",
          left: LOGO.x - LOGO.size / 2,
          top: LOGO.y - LOGO.size / 2,
        }}
      >
        {joined ? <Droplets size={LOGO.size} color={tone} delay={420} /> : null}
        <Animated.View style={body}>
          <Logo size={LOGO.size} lively />
        </Animated.View>
      </View>
      <View
        style={{
          position: "absolute",
          left: DROP.x - DROP.size / 2,
          top: DROP.y - DROP.size / 2,
        }}
      >
        <Animated.View entering={ZoomIn.delay(120).duration(360)}>
          <BubbleIcon tone={def.tone} icon={def.icon} size={DROP.size} lively />
        </Animated.View>
      </View>
    </View>
  );
}

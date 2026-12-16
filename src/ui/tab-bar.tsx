import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { router, type Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useTheme } from "@/theme/theme";
import { Entity } from "./entity";
import { BrainIcon, ChartIcon, GridIcon, HomeIcon, WaveIcon } from "./icons";

type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const ICONS = {
  index: HomeIcon,
  modules: GridIcon,
  brain: BrainIcon,
  progress: ChartIcon,
} as const;
type TabName = keyof typeof ICONS;

const DUMP_SIZE = 62;
/** Dépassement du bouton central au-dessus de la barre. */
const DUMP_RAISE = 18;

/**
 * Barre du bas flottante en verre dépoli : 4 onglets + le bouton central (l'entité)
 * qui ouvre le dump.
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useT();
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const labels: Record<TabName, string> = {
    index: t.tabs.home,
    modules: t.tabs.modules,
    brain: t.tabs.brain,
    progress: t.tabs.progress,
  };

  const tab = (index: number) => {
    const route = state.routes[index];
    const name = route.name as TabName;
    const Icon = ICONS[name];
    const focused = state.index === index;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={labels[name]}
        accessibilityState={{ selected: focused }}
        onPress={() => {
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            void Haptics.selectionAsync();
            navigateToTab(route.key);
          }
        }}
        className="flex-1 items-center gap-1 py-2"
      >
        <Icon color={focused ? colors.accent : colors.muted} />
        <Text
          className={`text-[11px] ${focused ? "font-semibold text-fg" : "font-medium text-muted"}`}
        >
          {labels[name]}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 px-4"
      style={{ paddingBottom: insets.bottom + 8 }}
    >
      <View pointerEvents="box-none">
        <View className="overflow-hidden rounded-full border border-fg/10">
          <BlurView
            intensity={40}
            tint={scheme === "dark" ? "dark" : "light"}
            // BlurView n'accepte pas `className` (pas d'interop NativeWind) : style direct.
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 8,
            }}
          >
            {tab(0)}
            {tab(1)}
            {/* Place réservée au bouton central, posé par-dessus (hors de la pilule qui rogne). */}
            <View style={{ width: DUMP_SIZE + 12 }} />
            {tab(2)}
            {tab(3)}
          </BlurView>
        </View>
        {/* Bouton du dump : fixe au centre, un peu au-dessus de la barre ; seule la forme ondule. */}
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0 items-center"
          style={{ top: -DUMP_RAISE }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.tabs.dump}
            hitSlop={6}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push("/dump");
            }}
          >
            <Entity size={DUMP_SIZE} lively fixed>
              <WaveIcon color="#12261c" size={24} strokeWidth={2.2} />
            </Entity>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

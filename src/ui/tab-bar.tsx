import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { router, type Tabs } from "expo-router";
import { useEffect, useState, type ComponentProps } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useTheme } from "@/theme/theme";

import { BrainIcon, ChartIcon, GridIcon, HomeIcon } from "./icons";
import { Logo } from "./logo";
import { calm, MotionView, swing, useClock } from "./motion";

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

/** Colonne (sur 5, la 3e est le bouton central) de chaque onglet. */
const SLOTS = [0, 1, 3, 4] as const;
const BAR_HEIGHT = 64;
const BLOB = 38;
/** Centre de l'icône dans la barre (icône 24, espace 4, libellé 14). */
const ICON_Y = (BAR_HEIGHT - 42) / 2 + 12;
const CAPTURE = 72;

/**
 * Barre du bas : pilule en verre ; une goutte pleine, de la matière du logo, glisse sous
 * l'icône de l'onglet actif, et au centre le logo vivant, un peu surélevé : il ouvre
 * le dump et écoute.
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useT();
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const labels: Record<TabName, string> = {
    index: t.tabs.home,
    modules: t.tabs.modules,
    brain: t.tabs.brain,
    progress: t.tabs.progress,
  };

  // Le blob actif glisse vers l'onglet courant.
  const slot = SLOTS[state.index] ?? 0;
  const x = useSharedValue(slot);
  useEffect(() => {
    x.set(
      withTiming(slot, {
        duration: 500,
        easing: Easing.bezier(0.65, 0, 0.35, 1),
      }),
    );
  }, [slot, x]);
  const column = width / 5;
  const activeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() * column + column / 2 - BLOB / 2 }],
  }));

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
        className="flex-1 items-center justify-center gap-1"
        style={{ height: BAR_HEIGHT }}
      >
        <Icon
          size={22}
          color={focused ? "#ffffff" : colors.muted}
          strokeWidth={focused ? 2.2 : 2}
        />
        <Text
          numberOfLines={1}
          className={`text-[10px] font-medium ${focused ? "text-fg" : "text-muted"}`}
        >
          {labels[name]}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 px-3"
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
    >
      <View
        pointerEvents="box-none"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {/* Verre : flou sur iOS ; surface pleine ailleurs (le flou Android reste transparent). */}
        <View
          pointerEvents="none"
          className="absolute inset-0 overflow-hidden rounded-full border border-fg/10"
        >
          {Platform.OS === "ios" ? (
            <BlurView
              intensity={40}
              tint={scheme === "dark" ? "dark" : "light"}
              style={{ position: "absolute", inset: 0 }}
            />
          ) : null}
          <View
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: `${colors.surface}${Platform.OS === "ios" ? "99" : ""}`,
            }}
          />
        </View>

        {width > 0 ? (
          <MotionView
            pointerEvents="none"
            style={[
              { position: "absolute", left: 0, top: ICON_Y - BLOB / 2 },
              activeStyle,
            ]}
          >
            <GlassBlob size={BLOB} key={slot} hop />
          </MotionView>
        ) : null}

        <View className="flex-row items-center px-1">
          {tab(0)}
          {tab(1)}
          <View className="flex-1 items-center">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.tabs.dump}
              hitSlop={6}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push({ pathname: "/dump", params: { voice: "1" } });
              }}
              style={{
                width: CAPTURE,
                height: CAPTURE,
                // Plus grand que la barre, sans l'agrandir.
                marginVertical: (BAR_HEIGHT - CAPTURE) / 2,
                alignItems: "center",
                justifyContent: "center",
                transform: [{ translateY: -16 }],
              }}
            >
              <Logo size={CAPTURE} lively />
            </Pressable>
          </View>
          {tab(2)}
          {tab(3)}
        </View>
      </View>
    </View>
  );
}

/**
 * Goutte de l'onglet actif : le vert du logo, forme qui ondule lentement.
 * `hop` : petit étirement à l'arrivée (changement d'onglet).
 */
function GlassBlob({ size, hop = false }: { size: number; hop?: boolean }) {
  const clock = useClock();
  const squash = useSharedValue(hop ? 1 : 0);
  useEffect(() => {
    if (hop)
      squash.set(
        withTiming(0, {
          duration: 600,
          easing: Easing.bezier(0.3, 1.2, 0.5, 1),
        }),
      );
  }, [squash, hop]);
  const style = useAnimatedStyle(() => {
    const m = swing(calm(clock.get()), 3500);
    const r = (base: number, phase: number) =>
      size * (base + 0.07 * Math.sin((m + phase) * Math.PI));
    const s = squash.get();
    return {
      borderTopLeftRadius: r(0.56, 0),
      borderTopRightRadius: r(0.44, 0.5),
      borderBottomRightRadius: r(0.52, 1),
      borderBottomLeftRadius: r(0.46, 1.5),
      transform: [
        { rotate: `${(m - 0.5) * 10}deg` },
        { scaleX: 1 + s * 0.2 },
        { scaleY: 1 - s * 0.12 },
      ],
    };
  });
  return (
    <MotionView
      style={[
        {
          width: size,
          height: size,
          overflow: "hidden",
        },
        style,
      ]}
    >
      <LinearGradient
        colors={["#2cbd83", "#028a52", "#01763f"]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={{ flex: 1 }}
      />
    </MotionView>
  );
}

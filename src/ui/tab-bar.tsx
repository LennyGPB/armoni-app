import { BlurView } from "expo-blur";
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

import { mix } from "./bubble-icon";
import { BrainIcon, ChartIcon, GridIcon, HomeIcon } from "./icons";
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
const BLOB = 60;
const CAPTURE = 64;

/**
 * Barre du bas (reprise de fluid-web) : pilule en verre, un blob vert translucide glisse
 * derrière l'onglet actif, et au centre le même blob de verre, un peu surélevé, avec une
 * onde qui bat : il ouvre le dump.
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
        <Icon size={24} color={focused ? colors.accent : colors.muted} />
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
        {/* Verre : flou sur iOS ; surface translucide ailleurs (le flou Android reste transparent). */}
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
              backgroundColor: `${colors.surface}${Platform.OS === "ios" ? "99" : "eb"}`,
            }}
          />
        </View>

        {width > 0 ? (
          <MotionView
            pointerEvents="none"
            style={[
              { position: "absolute", left: 0, top: (BAR_HEIGHT - BLOB) / 2 },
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
                alignItems: "center",
                justifyContent: "center",
                transform: [{ translateY: -16 }],
              }}
            >
              <View style={{ position: "absolute", inset: 0 }}>
                <GlassBlob size={CAPTURE} solid />
              </View>
              <Equalizer color={colors.accent} />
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
 * Blob de verre vert : fond accent translucide, liseré accent, forme qui ondule lentement.
 * `hop` : petit étirement à l'arrivée (changement d'onglet).
 */
function GlassBlob({
  size,
  hop = false,
  solid = false,
}: {
  size: number;
  hop?: boolean;
  /** Fond plein (teinte verre mélangée à la surface) : rien ne transparaît dessous. */
  solid?: boolean;
}) {
  const { colors } = useTheme();
  // Calculé hors du worklet (le thread UI ne peut pas appeler `mix`).
  const fill = solid
    ? mix(colors.surface, colors.accent, 0.15)
    : `${colors.accent}26`;
  const border = `${colors.accent}40`;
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
        { scaleX: 1 + s * 0.35 },
        { scaleY: 1 - s * 0.2 },
      ],
    };
  });
  return (
    <MotionView
      style={[
        {
          width: size,
          height: size,
          backgroundColor: fill,
          borderWidth: 1,
          borderColor: border,
        },
        style,
      ]}
    />
  );
}

const EQ_BARS = [
  { height: 10, delay: 0 },
  { height: 16, delay: 600 },
  { height: 20, delay: 300 },
  { height: 14, delay: 750 },
  { height: 8, delay: 150 },
];

/** Onde du bouton central : cinq barres qui battent, décalées. */
function Equalizer({ color }: { color: string }) {
  return (
    <View className="h-5 flex-row items-center" style={{ gap: 3 }}>
      {EQ_BARS.map((bar) => (
        <Bar key={bar.delay} color={color} {...bar} />
      ))}
    </View>
  );
}

function Bar({
  color,
  height,
  delay,
}: {
  color: string;
  height: number;
  delay: number;
}) {
  const clock = useClock();
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 - 0.65 * swing(calm(clock.get()) - delay, 550) }],
  }));
  return (
    <MotionView
      style={[
        { width: 3, height, borderRadius: 2, backgroundColor: color },
        style,
      ]}
    />
  );
}

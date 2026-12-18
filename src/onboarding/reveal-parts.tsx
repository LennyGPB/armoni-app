import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { DropCheck } from "@/ui/drop-check";
import { Thread, type Box } from "@/ui/threads";

import { useOnboardingT } from "./model";

// ─── Mots clés ───────────────────────────────────────────────

/** Une goutte jaillit de l'entité, un peu plus loin que sa place, puis revient. */
const SPROUT = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -90 }, { scale: 0.2 }] },
  70: {
    opacity: 1,
    transform: [{ translateY: 5 }, { scale: 1.05 }],
    easing: Easing.out(Easing.cubic),
  },
  100: {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
    easing: Easing.inOut(Easing.quad),
  },
}).duration(620);
const SPROUT_STEP = 150;

type Link = { from: { x: number; y: number }; to: { x: number; y: number } };

/** Fils d'une nuée de badges : entre voisins d'une ligne, puis un pont entre deux lignes. */
function linksOf(boxes: Box[]): Link[] {
  const rows: Box[][] = [];
  for (const box of boxes) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - box.y) < 4) row.push(box);
    else rows.push([box]);
  }
  const middle = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  return rows.flatMap((row, r) => {
    const links: Link[] = row
      .slice(1)
      .map((box, i) => ({ from: middle(row[i]), to: middle(box) }));
    if (r === 0) return links;
    // Le pont part de la paire qui se chevauche le plus : il descend presque droit.
    let best = { size: 0, x: 0, a: rows[r - 1][0], b: row[0] };
    for (const a of rows[r - 1])
      for (const b of row) {
        const left = Math.max(a.x, b.x);
        const size = Math.min(a.x + a.w, b.x + b.w) - left;
        if (size > best.size) best = { size, x: left + size / 2, a, b };
      }
    const { a, b, x, size } = best;
    if (size <= 0) return links;
    return [
      { from: { x, y: middle(a).y }, to: { x, y: middle(b).y } },
      ...links,
    ];
  });
}

/** Ce qu'Armoni a retenu : des gouttes qui jaillissent, puis se relient une à une. */
export function LinkedBadges({
  words,
  delay,
}: {
  words: readonly string[];
  /** Arrivée de la première goutte. */
  delay: number;
}) {
  const { colors } = useTheme();
  const [boxes, setBoxes] = useState<Record<number, Box>>({});
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [drawn, setDrawn] = useState(0);
  const placed = words.map((_, i) => boxes[i]).filter(Boolean);
  const links = placed.length === words.length ? linksOf(placed) : [];
  const total = links.length;

  // Les fils se tracent l'un après l'autre, une fois toutes les gouttes posées.
  useEffect(() => {
    if (total === 0 || drawn >= total) return;
    const wait = drawn === 0 ? delay + words.length * SPROUT_STEP + 480 : 170;
    const timer = setTimeout(() => setDrawn((n) => n + 1), wait);
    return () => clearTimeout(timer);
  }, [total, drawn, delay, words.length]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row flex-wrap justify-center"
      style={{ columnGap: 16, rowGap: 14 }}
      onLayout={(e) =>
        setArea({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        })
      }
    >
      <Svg
        pointerEvents="none"
        width={area.w}
        height={area.h}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        {links.slice(0, drawn).map((link, i) => (
          <Thread key={i} {...link} width={8} color={colors.accent} />
        ))}
      </Svg>
      {words.map((word, i) => (
        <View
          key={word}
          onLayout={(e) => {
            const { x, y, width, height } = e.nativeEvent.layout;
            setBoxes((all) => ({ ...all, [i]: { x, y, w: width, h: height } }));
          }}
        >
          <Animated.View entering={SPROUT.delay(delay + i * SPROUT_STEP)}>
            {/* Opaque : les fils passent dessous. */}
            <View
              style={{
                borderRadius: 999,
                paddingHorizontal: 17,
                paddingVertical: 10,
                backgroundColor: mix(colors.bg, colors.accent, 0.22),
              }}
            >
              <Text className="font-medium text-[15px] text-accent">
                {word}
              </Text>
            </View>
          </Animated.View>
        </View>
      ))}
    </View>
  );
}

// ─── Habitudes ───────────────────────────────────────────────

const DROP = 44;
const PAD = 14;
const GAP = 14;

/**
 * Premières habitudes : de grandes lignes qu'on garde ou qu'on laisse. Les habitudes gardées
 * qui se suivent sont reliées par leur goutte, comme une chaîne.
 */
export function HabitChain({
  habits,
  value,
  onChange,
  delay,
}: {
  habits: readonly string[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  delay: number;
}) {
  const t = useOnboardingT().onboarding.reveal;
  const { colors } = useTheme();
  const [rows, setRows] = useState<Record<number, { y: number; h: number }>>(
    {},
  );
  const [size, setSize] = useState({ w: 0, h: 0 });
  const kept = (i: number) => value.includes(habits[i]);
  const x = PAD + DROP / 2;

  return (
    <View className="gap-5">
      <View className="items-center gap-1">
        <Text
          accessibilityRole="header"
          className="text-center font-display text-2xl tracking-tight text-fg"
        >
          {t.habits}
        </Text>
        <Text className="text-center text-sm text-muted">{t.habitsHint}</Text>
      </View>
      <View
        style={{ gap: GAP }}
        onLayout={(e) =>
          setSize({
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          })
        }
      >
        <Svg
          pointerEvents="none"
          width={size.w}
          height={size.h}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          {habits.slice(1).map((habit, i) => {
            const a = rows[i];
            const b = rows[i + 1];
            if (!a || !b || !kept(i) || !kept(i + 1)) return null;
            return (
              <Thread
                key={habit}
                from={{ x, y: a.y + a.h / 2 }}
                to={{ x, y: b.y + b.h / 2 }}
                width={11}
                color={colors.accent}
              />
            );
          })}
        </Svg>
        {habits.map((habit, i) => (
          <View
            key={habit}
            onLayout={(e) => {
              const { y, height } = e.nativeEvent.layout;
              setRows((all) => ({ ...all, [i]: { y, h: height } }));
            }}
          >
            <Animated.View
              entering={FadeInDown.delay(delay + i * 130).duration(420)}
            >
              <HabitRow
                label={habit}
                kept={kept(i)}
                phase={i * 0.41}
                onPress={() =>
                  onChange(
                    kept(i)
                      ? value.filter((v) => v !== habit)
                      : // Dans l'ordre affiché, pas celui des clics.
                        habits.filter((h) => h === habit || value.includes(h)),
                  )
                }
              />
            </Animated.View>
          </View>
        ))}
      </View>
    </View>
  );
}

function HabitRow({
  label,
  kept,
  phase,
  onPress,
}: {
  label: string;
  kept: boolean;
  phase: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const press = useSharedValue(0);
  const body = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.get() * 0.03 }],
  }));
  const accent = colors.accent;

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: kept }}
      accessibilityLabel={label}
      onPressIn={() => press.set(withSpring(1))}
      onPressOut={() => press.set(withSpring(0))}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <Animated.View style={body}>
        {/* Opaque : les fils passent dessous et relient les gouttes d'une ligne à l'autre. */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
            minHeight: DROP + PAD * 2,
            paddingLeft: PAD,
            paddingRight: 20,
            paddingVertical: PAD,
            borderRadius: 32,
            borderWidth: 1,
            borderColor: kept ? `${accent}66` : `${colors.fg}1a`,
            backgroundColor: kept
              ? mix(colors.bg, accent, 0.16)
              : colors.surface,
          }}
        >
          <DropCheck checked={kept} size={DROP} phase={phase} />
          <Text
            className="min-w-0 flex-1 font-display"
            style={{
              fontSize: 18,
              lineHeight: 24,
              color: kept ? colors.fg : colors.muted,
            }}
          >
            {label}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

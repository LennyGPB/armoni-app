import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";

import { mix } from "./bubble-icon";
import type { IconComponent } from "./icons";
import { Thread } from "./threads";

export type BigOption = {
  value: string;
  label: string;
  icon: IconComponent;
  /** Matière propre à ce choix (ex. aube, nuit) ; par défaut, celle du groupe. */
  matter?: readonly [string, string, string];
};

const HEIGHT = 148;
const GAP = 14;
const ICON = 46;

/**
 * Choix entre 2 ou 3 réponses : de grandes bulles côte à côte. La bulle choisie gonfle et se
 * remplit de matière, les autres se tassent ; un fil liquide les relie.
 */
export function BigChoice({
  label,
  hint,
  options,
  value,
  onChange,
  multiple = false,
  color,
}: {
  label: string;
  hint?: string;
  options: readonly BigOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  multiple?: boolean;
  color?: string;
}) {
  const { colors } = useTheme();
  const tone = color ?? colors.accent;
  const [width, setWidth] = useState(0);
  const [touched, setTouched] = useState(false);
  const cell = (width - GAP * (options.length - 1)) / options.length;
  const on = (i: number) => value.includes(options[i].value);

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="font-display text-lg tracking-tight text-fg">
          {label}
        </Text>
        {hint ? <Text className="text-sm text-muted">{hint}</Text> : null}
      </View>
      <View
        accessibilityRole={multiple ? undefined : "radiogroup"}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: HEIGHT, gap: GAP, flexDirection: "row" }}
      >
        {width > 0 ? (
          <Svg
            pointerEvents="none"
            width={width}
            height={HEIGHT}
            style={{ position: "absolute", left: 0, top: 0 }}
          >
            {options.slice(1).map((option, i) => {
              // Plusieurs choix : entre deux voisines choisies. Un seul : autour de la choisie.
              const linked = multiple ? on(i) && on(i + 1) : on(i) || on(i + 1);
              if (!linked) return null;
              return (
                <Thread
                  key={option.value}
                  from={{ x: i * (cell + GAP) + cell / 2, y: HEIGHT / 2 }}
                  to={{ x: (i + 1) * (cell + GAP) + cell / 2, y: HEIGHT / 2 }}
                  width={11}
                  color={tone}
                  animate={touched}
                />
              );
            })}
          </Svg>
        ) : null}
        {width > 0
          ? options.map((option, i) => (
              <Bubble
                key={option.value}
                option={option}
                width={cell}
                tone={tone}
                phase={i * 0.37}
                selected={on(i)}
                dimmed={!multiple && value.length > 0 && !on(i)}
                role={multiple ? "checkbox" : "radio"}
                onPress={() => {
                  setTouched(true);
                  const rest = value.filter((v) => v !== option.value);
                  onChange(
                    on(i)
                      ? rest
                      : multiple
                        ? [...value, option.value]
                        : [option.value],
                  );
                }}
              />
            ))
          : null}
      </View>
    </View>
  );
}

function Bubble({
  option,
  width,
  tone,
  phase,
  selected,
  dimmed,
  role,
  onPress,
}: {
  option: BigOption;
  width: number;
  tone: string;
  phase: number;
  selected: boolean;
  dimmed: boolean;
  role: "checkbox" | "radio";
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const Icon = option.icon;
  const matter =
    option.matter ??
    ([
      mix(tone, "#ffffff", 0.2),
      mix(tone, "#000000", 0.2),
      mix(tone, "#000000", 0.55),
    ] as const);
  const base = colors.surface;
  const line = `${colors.fg}1a`;

  const size = useSharedValue(selected ? 1 : dimmed ? -1 : 0);
  const filled = useSharedValue(selected ? 1 : 0);
  const pressed = useSharedValue(0);
  const morph = useSharedValue(0);
  useEffect(() => {
    size.set(
      withSpring(selected ? 1 : dimmed ? -1 : 0, {
        damping: 9,
        stiffness: 170,
      }),
    );
    filled.set(withTiming(selected ? 1 : 0, { duration: 260 }));
  }, [size, filled, selected, dimmed]);
  useEffect(() => {
    morph.set(
      withRepeat(
        withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [morph]);

  const shape = useAnimatedStyle(() => {
    const r = (b: number, p: number) =>
      54 + b + 9 * Math.sin((morph.get() + phase + p) * Math.PI);
    const s = size.get();
    return {
      width,
      height: HEIGHT,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: base,
      borderWidth: 1,
      borderColor: line,
      borderTopLeftRadius: r(8, 0),
      borderTopRightRadius: r(-4, 0.5),
      borderBottomRightRadius: r(6, 1),
      borderBottomLeftRadius: r(-2, 1.5),
      transform: [
        { scale: 1 + s * (s > 0 ? 0.03 : 0.05) - pressed.get() * 0.05 },
      ],
    };
  });
  const liquid = useAnimatedStyle(() => ({
    position: "absolute",
    left: -1,
    right: -1,
    top: -1,
    bottom: -1,
    opacity: filled.get(),
  }));
  const ink = useAnimatedStyle(() => ({ opacity: filled.get() }));
  const rest = useAnimatedStyle(() => ({ opacity: 1 - filled.get() }));

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={option.label}
      accessibilityState={{ checked: selected }}
      onPressIn={() => pressed.set(withSpring(1))}
      onPressOut={() => pressed.set(withSpring(0))}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <Animated.View style={shape}>
        <Animated.View style={liquid}>
          <LinearGradient
            colors={matter}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
        <View style={{ height: ICON, width: ICON }}>
          <Animated.View style={rest}>
            <Icon size={ICON} color={tone} strokeWidth={1.7} />
          </Animated.View>
          <View style={{ position: "absolute" }}>
            <Animated.View style={ink}>
              {/* Relief : ombre décalée sous le trait nacré. */}
              <View style={{ position: "absolute", left: 1.5, top: 2 }}>
                <Icon size={ICON} color="rgba(0,0,0,0.25)" strokeWidth={1.8} />
              </View>
              <Icon
                size={ICON}
                color="rgba(255,255,255,0.96)"
                strokeWidth={1.8}
              />
            </Animated.View>
          </View>
        </View>
        <Text
          numberOfLines={2}
          className="px-2 text-center font-display"
          style={{
            marginTop: 10,
            fontSize: 16,
            lineHeight: 21,
            color: selected ? "#ffffff" : colors.soft,
          }}
        >
          {option.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

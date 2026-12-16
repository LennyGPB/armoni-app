import * as Haptics from "expo-haptics";
import { useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type LayoutRectangle,
} from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";

import type { IconComponent } from "./icons";
import { Thread, type Box } from "./threads";

export type ChipOption = { value: string; label: string; icon?: IconComponent };

const OTHER = "__other__";

/**
 * Puces de choix en pilule (D.A. validée) : les puces choisies sont reliées, dans l'ordre
 * du choix, par des fils liquides. Une puce « Autre » ouvre un champ libre.
 */
export function ChipGroup({
  label,
  hint,
  options,
  value,
  onChange,
  multiple = false,
  max,
  other,
  linked = false,
}: {
  /** Intitulé visible (absent : le titre de l'écran suffit). */
  label?: string;
  hint?: string;
  options: readonly ChipOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  multiple?: boolean;
  max?: number;
  other?: { label: string; placeholder?: string };
  /**
   * Toutes les puces reliées à leurs voisines (onglets, choix unique) : fils discrets,
   * vert pour ceux qui touchent la puce choisie.
   */
  linked?: boolean;
}) {
  const { colors } = useTheme();
  const known = new Set(options.map((o) => o.value));
  const otherValue = value.find((v) => !known.has(v)) ?? "";
  const [otherOpen, setOtherOpen] = useState(otherValue !== "");
  // Les fils ne se tracent qu'après une interaction (pas à l'ouverture de l'écran).
  const [touched, setTouched] = useState(false);
  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  const [area, setArea] = useState({ w: 0, h: 0 });
  const selectedKnown = value.filter((v) => known.has(v));
  const count = selectedKnown.length + (otherOpen && otherValue ? 1 : 0);
  const full = multiple && max !== undefined && count >= max;
  const selectedKeys = [...selectedKnown, ...(otherOpen ? [OTHER] : [])];

  const withOther = (keys: string[], text: string, open: boolean) =>
    open && text.trim() ? [...keys, text] : keys;

  function toggle(option: string) {
    setTouched(true);
    const selected = selectedKnown.includes(option);
    if (!multiple) {
      setOtherOpen(false);
      onChange(selected ? [] : [option]);
      return;
    }
    if (selected) {
      onChange(
        withOther(
          selectedKnown.filter((v) => v !== option),
          otherValue,
          otherOpen,
        ),
      );
    } else if (!full) {
      onChange(withOther([...selectedKnown, option], otherValue, otherOpen));
    }
  }

  function toggleOther() {
    setTouched(true);
    if (otherOpen) {
      setOtherOpen(false);
      onChange(selectedKnown);
      return;
    }
    if (full) return;
    setOtherOpen(true);
    if (!multiple) onChange([]);
  }

  const measure = (key: string) => (layout: LayoutRectangle) =>
    setBoxes((prev) => {
      const b = prev[key];
      if (b && b.x === layout.x && b.y === layout.y && b.w === layout.width)
        return prev;
      return {
        ...prev,
        [key]: { x: layout.x, y: layout.y, w: layout.width, h: layout.height },
      };
    });

  const center = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const placed = selectedKeys
    .map((k) => boxes[k])
    .filter((b): b is Box => Boolean(b));

  return (
    <View className="gap-4">
      {label ? (
        <View className="gap-1">
          <Text className="font-display text-xl text-fg">{label}</Text>
          {hint ? <Text className="text-sm text-muted">{hint}</Text> : null}
        </View>
      ) : null}
      <View
        className="flex-row flex-wrap gap-2"
        onLayout={(e) =>
          setArea({
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          })
        }
      >
        {/* Calque des fils, sous les puces (taille explicite : un <Svg> n'a pas de taille par défaut fiable). */}
        <Svg
          width={area.w}
          height={area.h}
          style={{ position: "absolute", left: 0, top: 0 }}
          pointerEvents="none"
        >
          {linked
            ? options.slice(1).map((option, i) => {
                const a = boxes[options[i].value];
                const b = boxes[option.value];
                if (!a || !b) return null;
                const active =
                  selectedKnown.includes(options[i].value) ||
                  selectedKnown.includes(option.value);
                return (
                  <Thread
                    key={`${options[i].value}>${option.value}:${active}`}
                    from={center(a)}
                    to={center(b)}
                    color={active ? colors.accent : colors.fg}
                    opacity={active ? 1 : 0.12}
                    animate={touched && active}
                  />
                );
              })
            : null}
          {(linked ? [] : placed.slice(1)).map((box, i) => (
            <Thread
              key={`${selectedKeys[i]}>${selectedKeys[i + 1]}`}
              from={center(placed[i])}
              to={center(box)}
              color={colors.accent}
              animate={touched}
            />
          ))}
        </Svg>
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            icon={option.icon}
            pressed={selectedKnown.includes(option.value)}
            disabled={!selectedKnown.includes(option.value) && full}
            onPress={() => toggle(option.value)}
            onLayout={measure(option.value)}
          />
        ))}
        {other ? (
          <Chip
            label={other.label}
            pressed={otherOpen}
            disabled={!otherOpen && full}
            onPress={toggleOther}
            onLayout={measure(OTHER)}
          />
        ) : null}
      </View>
      {other && otherOpen ? (
        <Animated.View entering={FadeInDown.duration(260)}>
          <BareInput
            defaultValue={otherValue}
            placeholder={other.placeholder}
            maxLength={60}
            autoFocus
            onChangeText={(text) =>
              onChange(withOther(selectedKnown, text, true))
            }
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

function Chip({
  label,
  icon: Icon,
  pressed,
  disabled,
  onPress,
  onLayout,
}: {
  label: string;
  icon?: IconComponent;
  pressed: boolean;
  disabled?: boolean;
  onPress: () => void;
  onLayout: (layout: LayoutRectangle) => void;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return (
    <Animated.View
      style={style}
      onLayout={(e) => onLayout(e.nativeEvent.layout)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: pressed, disabled }}
        disabled={disabled}
        onPressIn={() =>
          scale.set(withSpring(0.94, { damping: 18, stiffness: 420 }))
        }
        onPressOut={() =>
          scale.set(withSpring(1, { damping: 12, stiffness: 260 }))
        }
        onPress={() => {
          void Haptics.selectionAsync();
          // Petit rebond « goutte » à la sélection.
          if (!pressed)
            scale.set(withSequence(withSpring(1.06), withSpring(1)));
          onPress();
        }}
        className={`h-11 flex-row items-center gap-2 rounded-full px-4 ${
          pressed ? "bg-accent" : "border border-fg/10 bg-surface"
        } ${disabled ? "opacity-40" : ""}`}
      >
        {Icon ? (
          <Icon size={18} color={pressed ? colors.onAccent : colors.soft} />
        ) : null}
        <Text
          className={`font-medium text-[15px] ${pressed ? "text-on-accent" : "text-fg"}`}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** Champ « page blanche » : grand texte, simple trait dessous qui s'allume au focus. */
export function BareInput({
  multiline,
  ...props
}: React.ComponentProps<typeof TextInput>) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.accent}
      multiline={multiline}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      className={`border-b-2 pb-2 font-sans text-xl text-fg ${focused ? "border-accent" : "border-fg/12"}`}
      // Web : pas de contour de focus du navigateur (le trait du bas suffit).
      style={[
        { outlineWidth: 0 },
        multiline ? { minHeight: 110, textAlignVertical: "top" } : null,
      ]}
    />
  );
}

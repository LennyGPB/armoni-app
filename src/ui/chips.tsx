import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type LayoutRectangle,
} from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";

import { CheckIcon, type IconComponent } from "./icons";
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
  color,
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
  /** Couleur des puces choisies et des fils (module) ; par défaut, l'accent. */
  color?: string;
}) {
  const { colors } = useTheme();
  const tone = color ?? colors.accent;
  // Choix unique : toujours relié à ses voisines (fils verts autour de la puce choisie).
  // Choix multiple : les puces choisies se relient dans l'ordre du choix.
  const neighbours = linked || !multiple;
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
          <Text className="font-display text-lg tracking-tight text-fg">
            {label}
          </Text>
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
          {neighbours
            ? options.slice(1).map((option, i) => {
                const a = boxes[options[i].value];
                const b = boxes[option.value];
                // Puces sur deux lignes : pas de fil (il traverserait la rangée en diagonale).
                if (!a || !b || Math.abs(a.y - b.y) > 4) return null;
                const active =
                  selectedKnown.includes(options[i].value) ||
                  selectedKnown.includes(option.value);
                // Choix simple : seuls les fils de la puce choisie (ils se tracent au clic).
                if (!active && !linked) return null;
                return (
                  <Thread
                    key={`${options[i].value}>${option.value}:${active}`}
                    from={center(a)}
                    to={center(b)}
                    color={active ? tone : colors.fg}
                    opacity={active ? 1 : 0.12}
                    animate={touched && active}
                  />
                );
              })
            : null}
          {(neighbours ? [] : placed.slice(1)).map((box, i) => (
            <Thread
              key={`${selectedKeys[i]}>${selectedKeys[i + 1]}`}
              from={center(placed[i])}
              to={center(box)}
              color={tone}
              animate={touched}
            />
          ))}
        </Svg>
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            tone={tone}
            icon={option.icon}
            pressed={selectedKnown.includes(option.value)}
            compact={linked}
            disabled={!selectedKnown.includes(option.value) && full}
            onPress={() => toggle(option.value)}
            onLayout={measure(option.value)}
          />
        ))}
        {other ? (
          <Chip
            label={other.label}
            tone={tone}
            compact={linked}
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
  compact = false,
  disabled,
  tone,
  onPress,
  onLayout,
}: {
  label: string;
  /** Couleur de la puce choisie. */
  tone: string;
  icon?: IconComponent;
  pressed: boolean;
  /** Petite puce de filtre (onglets) : sans coche. */
  compact?: boolean;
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
        className={`flex-row items-center gap-2 rounded-full border ${
          compact ? "h-9 px-4" : "min-h-12 px-5"
        } ${pressed ? "" : "border-fg/8 bg-surface"} ${
          disabled ? "opacity-35" : ""
        }`}
        style={
          pressed ? { borderColor: tone, backgroundColor: tone } : undefined
        }
      >
        {pressed && !compact && !Icon ? (
          <Animated.View
            entering={ZoomIn.springify().damping(12)}
            className="-ml-1"
          >
            <CheckIcon size={16} color={colors.onAccent} strokeWidth={2.4} />
          </Animated.View>
        ) : null}
        {Icon ? (
          <Icon size={20} color={pressed ? colors.onAccent : colors.soft} />
        ) : null}
        <Text
          className={`font-medium ${compact ? "text-sm" : "text-[15px]"} ${pressed ? "text-on-accent" : "text-soft"}`}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/**
 * Champ « page blanche » (miroir de BareInput, fluid-web) : sans cadre, grand texte.
 * Vide et inactif, un curseur vert clignote devant le texte d'exemple.
 */
export function BareInput({
  multiline,
  ...props
}: React.ComponentProps<typeof TextInput>) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState(Boolean(props.defaultValue));
  const empty = props.value !== undefined ? props.value === "" : !typed;
  // Texte libre (pas un montant, une date ou une recherche) : il revient à la ligne et le champ
  // grandit. « Entrée » valide toujours ; seul `multiline` explicite accepte des sauts de ligne.
  const wraps =
    multiline === undefined &&
    !props.keyboardType &&
    !props.secureTextEntry &&
    (props.maxLength ?? 0) >= 60;
  return (
    <View>
      {empty && !focused ? <Caret multiline={multiline} /> : null}
      <TextInput
        placeholderTextColor={`${colors.muted}b3`}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        multiline={multiline || wraps}
        submitBehavior={wraps ? "blurAndSubmit" : undefined}
        {...props}
        onChangeText={(text) => {
          setTyped(text !== "");
          props.onChangeText?.(text);
        }}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        className={`pl-2 font-display-regular text-2xl text-fg ${multiline || wraps ? "leading-8" : "min-h-12"}`}
        // Web : pas de contour de focus du navigateur.
        style={[
          { outlineWidth: 0 },
          multiline
            ? { minHeight: 110, textAlignVertical: "top", paddingTop: 0 }
            : wraps
              ? {
                  minHeight: 48,
                  textAlignVertical: "top",
                  paddingTop: 8,
                  paddingBottom: 8,
                }
              : null,
        ]}
      />
    </View>
  );
}

/** Curseur qui clignote net, comme dans un éditeur (1,05 s). */
function Caret({ multiline }: { multiline?: boolean }) {
  const { colors } = useTheme();
  const on = useSharedValue(1);
  useEffect(() => {
    const step = { duration: 0, easing: Easing.linear };
    on.set(
      withRepeat(
        withSequence(
          withDelay(525, withTiming(0, step)),
          withDelay(525, withTiming(1, step)),
        ),
        -1,
      ),
    );
  }, [on]);
  // Tout le style dans le style animé (Android).
  const style = useAnimatedStyle(() => ({
    position: "absolute",
    left: 0,
    top: multiline ? 4 : 10,
    width: 2,
    height: 28,
    borderRadius: 1,
    backgroundColor: colors.accent,
    opacity: on.get(),
  }));
  return <Animated.View pointerEvents="none" style={style} />;
}

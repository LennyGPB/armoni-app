import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View, type LayoutRectangle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { BigChoice } from "@/ui/big-choice";
import { BareInput, ChipGroup } from "@/ui/chips";
import { LiquidGauge } from "@/ui/liquid-gauge";
import { CheckIcon, MoonIcon, SunIcon } from "@/ui/icons";
import { Thread, type Box } from "@/ui/threads";

import {
  ASPIRATIONS,
  CHRONOTYPES,
  DAILY_TIMES,
  IDENTITIES,
  INTERESTS,
  MAX_ASPIRATIONS,
  MODULE_LIST,
  lookup,
  useOnboardingT,
  type Identity,
  type ModuleKey,
  type OnboardingState,
  type Rhythm,
} from "./model";

type IdentityValue = OnboardingState["identity"];

export function IdentityField({
  value,
  onChange,
}: {
  value: IdentityValue;
  onChange: (value: IdentityValue) => void;
}) {
  const t = useOnboardingT();
  return (
    <ChipGroup
      options={IDENTITIES.map((key) => ({
        value: key,
        label: t.options.identity[key],
      }))}
      value={value.identityTags}
      multiple
      onChange={(tags) =>
        onChange({
          ...value,
          identityTags: tags.filter((tag): tag is Identity =>
            (IDENTITIES as readonly string[]).includes(tag),
          ),
        })
      }
    />
  );
}

export function IdentityDetailField({
  value,
  onChange,
}: {
  value: IdentityValue;
  onChange: (value: IdentityValue) => void;
}) {
  const t = useOnboardingT();
  return (
    <BareInput
      accessibilityLabel={t.onboarding.identityDetail.label}
      placeholder={t.onboarding.identityDetail.placeholder}
      defaultValue={value.identity ?? ""}
      maxLength={200}
      multiline
      autoFocus
      onChangeText={(text) => onChange({ ...value, identity: text || null })}
    />
  );
}

export function AspirationsField({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const t = useOnboardingT();
  return (
    <ChipGroup
      options={ASPIRATIONS.map((key) => ({
        value: key,
        label: t.options.aspirations[key],
      }))}
      value={value}
      multiple
      max={MAX_ASPIRATIONS}
      other={{
        label: t.onboarding.other,
        placeholder: t.onboarding.aspirations.otherPlaceholder,
      }}
      onChange={onChange}
    />
  );
}

export function InterestsField({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const t = useOnboardingT();
  return (
    <ChipGroup
      options={INTERESTS.map((key) => ({
        value: key,
        label: t.options.interests[key],
      }))}
      value={value}
      multiple
      other={{
        label: t.onboarding.other,
        placeholder: t.onboarding.interests.otherPlaceholder,
      }}
      onChange={onChange}
    />
  );
}

/** Matière des deux rythmes : l'aube et la nuit. */
const DAWN = ["#fbe3b5", "#eeb07c", "#b9705c"] as const;
const NIGHT = ["#a9a6dc", "#5b5a9c", "#25244a"] as const;

export function RhythmField({
  value,
  onChange,
}: {
  value: Rhythm;
  onChange: (value: Rhythm) => void;
}) {
  const t = useOnboardingT();
  return (
    <View className="gap-10">
      <BigChoice
        label={t.onboarding.rhythm.chronotype}
        options={CHRONOTYPES.map((key) => ({
          value: key,
          label: t.options.chronotype[key],
          icon: key === "early" ? SunIcon : MoonIcon,
          matter: key === "early" ? DAWN : NIGHT,
        }))}
        value={value.chronotype ? [value.chronotype] : []}
        onChange={(next) =>
          onChange({
            ...value,
            chronotype: CHRONOTYPES.find((k) => k === next[0]) ?? null,
          })
        }
      />
      <LiquidGauge
        label={t.onboarding.rhythm.dailyTime}
        options={DAILY_TIMES.map((key) => ({
          value: key,
          label: t.options.dailyTime[key],
        }))}
        value={value.dailyTime ?? undefined}
        onChange={(next) =>
          onChange({
            ...value,
            dailyTime: DAILY_TIMES.find((k) => k === next) ?? null,
          })
        }
      />
    </View>
  );
}

// ─── Cellules reliées (tons, modules) ────────────────────────

/** Petite coche ronde : pleine (accent) quand l'élément est choisi. */
function Check({ on }: { on: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      className={`h-6 w-6 items-center justify-center rounded-full border ${
        on ? "border-accent bg-accent" : "border-fg/15"
      }`}
    >
      {on ? (
        <CheckIcon size={15} color={colors.onAccent} strokeWidth={2.4} />
      ) : null}
    </View>
  );
}

/** Cellule pressable : rebond « goutte » quand on la choisit. Fond opaque (cache les attaches des fils). */
export function Cell({
  pressed,
  onPress,
  onLayout,
  style,
  className,
  children,
}: {
  pressed: boolean;
  onPress: () => void;
  onLayout?: (layout: LayoutRectangle) => void;
  style?: object;
  className?: string;
  children: ReactNode;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return (
    <View style={style} onLayout={(e) => onLayout?.(e.nativeEvent.layout)}>
      <Animated.View style={animated}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: pressed }}
          onPressIn={() =>
            scale.set(withSpring(0.97, { damping: 18, stiffness: 420 }))
          }
          onPressOut={() =>
            scale.set(withSpring(1, { damping: 12, stiffness: 260 }))
          }
          onPress={() => {
            void Haptics.selectionAsync();
            if (!pressed)
              scale.set(withSequence(withSpring(1.03), withSpring(1)));
            onPress();
          }}
          className={`overflow-hidden rounded-4xl border bg-surface ${
            pressed ? "border-accent" : "border-fg/10"
          } ${className ?? ""}`}
        >
          {/* Teinte de sélection, par-dessus le fond opaque. */}
          {pressed ? <View className="absolute inset-0 bg-accent/8" /> : null}
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Modules : cartes empilées, reliées ; un fil s'allume quand ses deux modules sont choisis. */
export function ModulesField({
  value,
  onChange,
}: {
  value: ModuleKey[];
  onChange: (value: ModuleKey[]) => void;
}) {
  const t = useOnboardingT();
  const { colors } = useTheme();
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [touched, setTouched] = useState(false);
  const on = (i: number) => value.includes(MODULE_LIST[i].key);

  return (
    <View
      className="gap-6"
      onLayout={(e) =>
        setArea({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        })
      }
    >
      {boxes.filter(Boolean).length === MODULE_LIST.length ? (
        <Svg
          width={area.w}
          height={area.h}
          style={{ position: "absolute", left: 0, top: 0 }}
          pointerEvents="none"
        >
          {boxes.slice(1).flatMap((b, i) => {
            const a = boxes[i];
            const active = on(i) && on(i + 1);
            return [0.3, 0.7].map((ratio, strand) => (
              <Thread
                key={`${i}-${strand}-${active ? "on" : "off"}`}
                from={{ x: a.x + a.w * ratio, y: a.y + a.h - 10 }}
                to={{ x: a.x + a.w * ratio, y: b.y + 10 }}
                bend={strand === 0 ? -4 : 4}
                width={strand === 0 ? 5 : 4.5}
                color={colors.accent}
                opacity={active ? 1 : 0.3}
                animate={touched && active}
              />
            ));
          })}
        </Svg>
      ) : null}
      {MODULE_LIST.map((module, index) => {
        const pressed = value.includes(module.key);
        return (
          <Cell
            key={module.key}
            pressed={pressed}
            onLayout={(l) =>
              setBoxes((prev) => {
                const next = [...prev];
                next[index] = { x: l.x, y: l.y, w: l.width, h: l.height };
                return next;
              })
            }
            onPress={() => {
              setTouched(true);
              onChange(
                pressed
                  ? value.filter((k) => k !== module.key)
                  : [...value, module.key],
              );
            }}
          >
            <View className="flex-row items-center gap-4 py-4 pl-4 pr-5">
              <BubbleIcon tone={module.tone} icon={module.icon} size={48} />
              <View className="flex-1 gap-0.5">
                <Text className="font-display text-lg text-fg">
                  {lookup(t.registry, `${module.key}.name`)}
                </Text>
                <Text className="text-sm leading-snug text-muted">
                  {lookup(t.registry, `${module.key}.description`)}
                </Text>
              </View>
              <Check on={pressed} />
            </View>
          </Cell>
        );
      })}
    </View>
  );
}

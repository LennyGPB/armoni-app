import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  type LayoutRectangle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import Svg from "react-native-svg";

import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { BareInput, ChipGroup } from "@/ui/chips";
import {
  BoltIcon,
  CheckIcon,
  LeafIcon,
  ListIcon,
  MoonIcon,
  SmileIcon,
  SunIcon,
  type IconComponent,
} from "@/ui/icons";
import { Thread, type Box } from "@/ui/threads";

import {
  ASPIRATIONS,
  CHRONOTYPES,
  DAILY_TIMES,
  IDENTITIES,
  INTERESTS,
  MAX_ASPIRATIONS,
  MODULE_LIST,
  POPULAR_TONE,
  TONES,
  lookup,
  useOnboardingT,
  type Identity,
  type ModuleKey,
  type OnboardingState,
  type Rhythm,
  type ToneKey,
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

export function RhythmField({
  value,
  onChange,
}: {
  value: Rhythm;
  onChange: (value: Rhythm) => void;
}) {
  const t = useOnboardingT();
  return (
    <View className="gap-8">
      <ChipGroup
        label={t.onboarding.rhythm.chronotype}
        options={CHRONOTYPES.map((key) => ({
          value: key,
          label: t.options.chronotype[key],
          icon: key === "early" ? SunIcon : MoonIcon,
        }))}
        value={value.chronotype ? [value.chronotype] : []}
        onChange={(next) =>
          onChange({
            ...value,
            chronotype: CHRONOTYPES.find((k) => k === next[0]) ?? null,
          })
        }
      />
      <ChipGroup
        label={t.onboarding.rhythm.dailyTime}
        options={DAILY_TIMES.map((key) => ({
          value: key,
          label: t.options.dailyTime[key],
        }))}
        value={value.dailyTime ? [value.dailyTime] : []}
        onChange={(next) =>
          onChange({
            ...value,
            dailyTime: DAILY_TIMES.find((k) => k === next[0]) ?? null,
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
function Cell({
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

const TONE_ICONS: Record<ToneKey, IconComponent> = {
  BUDDY: SmileIcon,
  COACH: BoltIcon,
  SAGE: LeafIcon,
  ASSISTANT: ListIcon,
};

const TONE_GAP = 36;
const SIDE = 20;

/**
 * Choix du ton : carrousel de cartes reliées par des fils liquides ;
 * les fils qui touchent le ton choisi sont pleins, les autres estompés.
 */
export function ToneField({
  value,
  onChange,
}: {
  value: ToneKey;
  onChange: (value: ToneKey) => void;
}) {
  const t = useOnboardingT();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(300, Math.round(width * 0.78));
  const step = cardWidth + TONE_GAP;
  const selected = TONES.indexOf(value);
  const [visible, setVisible] = useState(selected);
  const [touched, setTouched] = useState(false);
  const [height, setHeight] = useState(0);
  const contentWidth =
    SIDE * 2 + TONES.length * cardWidth + (TONES.length - 1) * TONE_GAP;

  return (
    <View className="gap-4">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        contentOffset={{ x: selected * step, y: 0 }}
        contentContainerStyle={{
          paddingHorizontal: SIDE,
          gap: TONE_GAP,
          paddingVertical: 4,
        }}
        style={{ marginHorizontal: -SIDE }}
        scrollEventThrottle={32}
        onScroll={(e) =>
          setVisible(
            Math.max(
              0,
              Math.min(
                TONES.length - 1,
                Math.round(e.nativeEvent.contentOffset.x / step),
              ),
            ),
          )
        }
      >
        {height > 0 ? (
          <Svg
            width={contentWidth}
            height={height + 8}
            style={{ position: "absolute", left: 0, top: 0 }}
            pointerEvents="none"
          >
            {TONES.slice(1).map((_, i) => {
              const active = i === selected || i + 1 === selected;
              const x1 = SIDE + i * step + cardWidth - 12;
              const y = 4 + height / 2;
              return (
                <Thread
                  key={`${i}-${active ? "on" : "off"}`}
                  from={{ x: x1, y }}
                  to={{ x: x1 + TONE_GAP + 24, y }}
                  bend={9}
                  width={6}
                  color={colors.accent}
                  opacity={active ? 1 : 0.35}
                  animate={touched && active}
                />
              );
            })}
          </Svg>
        ) : null}
        {TONES.map((tone, index) => {
          const pressed = tone === value;
          const Icon = TONE_ICONS[tone];
          return (
            <Cell
              key={tone}
              pressed={pressed}
              style={{ width: cardWidth }}
              onLayout={index === 0 ? (l) => setHeight(l.height) : undefined}
              className="min-h-60 justify-between gap-6 p-7"
              onPress={() => {
                setTouched(true);
                onChange(tone);
              }}
            >
              <View className="gap-4">
                <View className="flex-row items-center justify-between">
                  <BubbleIcon tone="entity" icon={Icon} size={48} />
                  <Check on={pressed} />
                </View>
                <View className="gap-1">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="font-display text-2xl text-fg">
                      {t.options.tone[tone].name}
                    </Text>
                    {tone === POPULAR_TONE ? (
                      <View className="rounded-full bg-accent/12 px-2.5 py-0.5">
                        <Text className="font-medium text-xs text-accent">
                          {t.onboarding.tone.popular}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text className="text-sm text-muted">
                    {t.options.tone[tone].description}
                  </Text>
                </View>
              </View>
              <Text className="text-[17px] leading-relaxed text-soft">
                {t.options.tone[tone].example}
              </Text>
            </Cell>
          );
        })}
      </ScrollView>
      <View
        className="flex-row justify-center gap-1.5"
        accessibilityElementsHidden
      >
        {TONES.map((tone, index) => (
          <View
            key={tone}
            className={`h-1.5 rounded-full ${index === visible ? "w-5 bg-accent" : "w-1.5 bg-fg/20"}`}
          />
        ))}
      </View>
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

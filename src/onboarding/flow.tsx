import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useNotificationsT } from "@/i18n/notifications-messages";
import { ApiError, api } from "@/lib/api";
import { ME_KEY, type Me } from "@/lib/auth";
import { rpcOk } from "@/lib/rpc";
import { AskReminders, defaultTimes } from "@/notifications/ask";
import { requestPermission, supported } from "@/notifications/schedule";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { GlassSheet } from "@/ui/glass-sheet";
import {
  ArrowLeftIcon,
  MoonIcon,
  SmileIcon,
  SparkIcon,
  SunIcon,
  UserIcon,
} from "@/ui/icons";

import {
  AspirationsField,
  IdentityDetailField,
  IdentityField,
  InterestsField,
  ModulesField,
  RhythmField,
} from "./fields";
import {
  MAX_ASPIRATIONS,
  MODULES,
  buildSteps,
  format,
  hasAnswer,
  lookup,
  moduleOfStep,
  screenQuestions,
  useOnboardingT,
  type Generated,
  type OnboardingState,
  type OnboardingStep,
} from "./model";
import { ModuleQuestions } from "./module-questions";
import { bottomSpace } from "@/ui/bottom-space";
import { LiquidButton } from "@/ui/liquid-button";
import { ToneField } from "./tone-field";
import { HeartIcon } from "./choice-icons";
import { FINALE_MS, Generating, type Morsel } from "./generating";
import { Reveal } from "./reveal";
import { Welcome } from "./welcome";

export const ONBOARDING_KEY = ["onboarding"] as const;

type ErrorKey = "save" | "generate" | "invalid";

/**
 * Parcours d'onboarding : un écran par étape, enregistré dès qu'on continue
 * (on reprend au même endroit si on quitte l'app). Fin : portrait IA + habitudes.
 */
export function OnboardingFlow({ initial }: { initial: OnboardingState }) {
  const t = useOnboardingT();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [identity, setIdentity] = useState(initial.identity);
  const [aspirations, setAspirations] = useState(initial.aspirations);
  const [interests, setInterests] = useState(initial.interests);
  const [rhythm, setRhythm] = useState(initial.rhythm);
  const [tone, setTone] = useState(initial.tone);
  const [modules, setModules] = useState(initial.modules);
  const [moduleAnswers, setModuleAnswers] = useState(initial.moduleAnswers);
  const [generated, setGenerated] = useState<Generated | null>(
    initial.generated,
  );
  const [keptHabits, setKeptHabits] = useState(
    initial.generated?.suggestedHabits ?? [],
  );

  const [step, setStep] = useState<OnboardingStep>(initial.step);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const [error, setError] = useState<ErrorKey | null>(null);
  const [pending, setPending] = useState(false);
  const [generating, setGenerating] = useState(false);
  // Portrait prêt : l'entité avale les dernières réponses avant de le montrer.
  const [finishing, setFinishing] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  // Dernier écran, propre à l'app : l'heure de la notification du matin.
  const [asking, setAsking] = useState(false);
  const [morning, setMorning] = useState<string | null>(null);
  // Un appel IA coûte : jamais deux lancements pour le même passage sur l'écran.
  const generationStarted = useRef(false);

  const steps = buildSteps(modules);
  const index = Math.max(0, steps.indexOf(step));
  const moduleStep = moduleOfStep(step);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [step, asking]);

  const runGeneration = useCallback(async () => {
    generationStarted.current = true;
    setError(null);
    setGenerating(true);
    try {
      const result = await api<Generated>("/onboarding/generate", {
        method: "POST",
        timeout: 60_000,
      });
      setGenerated(result);
      setKeptHabits(result.suggestedHabits);
      setFinishing(true);
      await new Promise((resolve) => setTimeout(resolve, FINALE_MS));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDirection("next");
      setStep("reveal");
    } catch {
      setError("generate");
    } finally {
      setGenerating(false);
      setFinishing(false);
    }
  }, []);

  // L'écran de génération se lance tout seul.
  useEffect(() => {
    if (step === "generate" && !generationStarted.current) void runGeneration();
  }, [step, runGeneration]);

  function canContinue(): boolean {
    if (step === "aspirations") return aspirations.length > 0;
    if (step === "rhythm")
      return rhythm.chronotype !== null && rhythm.dailyTime !== null;
    if (step === "modules") return modules.length > 0;
    return true;
  }

  /** Écran facultatif sans réponse : le bouton devient « Passer ». */
  function isSkippable(): boolean {
    if (step === "identity") return identity.identityTags.length === 0;
    if (step === "identityDetail") return !identity.identity?.trim();
    if (step === "interests") return interests.length === 0;
    if (moduleStep) {
      return !hasAnswer(
        screenQuestions(moduleStep.key, moduleStep.screen),
        moduleAnswers[moduleStep.key] ?? {},
      );
    }
    return false;
  }

  function stepData(current: OnboardingStep): unknown {
    switch (current) {
      case "identity":
      case "identityDetail":
        return identity;
      case "aspirations":
        return { aspirations };
      case "interests":
        return { interests };
      case "rhythm":
        return { rhythm };
      case "tone":
        return { tone };
      case "modules":
        return { modules };
      default: {
        const screen = moduleOfStep(current);
        return screen ? (moduleAnswers[screen.key] ?? {}) : null;
      }
    }
  }

  async function next(force = false, remind = false) {
    if (!canContinue() || pending) return;
    if (step === "reveal" && !asking && supported) {
      setDirection("next");
      setAsking(true);
      return;
    }
    // « Qui es-tu ? » sans réponse : on explique pourquoi c'est utile avant de passer.
    if (step === "identity" && identity.identityTags.length === 0 && !force) {
      setConfirmSkip(true);
      return;
    }
    setConfirmSkip(false);
    setError(null);
    setPending(true);
    try {
      if (step === "reveal") {
        if (remind) await requestPermission().catch(() => undefined);
        await api("/onboarding/finish", {
          method: "POST",
          body: { keptHabits },
        });
        // Après la fin, qui pose les heures par défaut. Sans gravité si ça échoue (Profil).
        if (remind && morning)
          await rpcOk("profile", "updateDailyTimes", {
            ...defaultTimes(rhythm.chronotype),
            briefTime: morning,
          }).catch(() => undefined);
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        // Le garde de navigation bascule tout seul vers l'accueil.
        queryClient.setQueryData<Me>(ME_KEY, (me) =>
          me ? { ...me, onboarded: true } : me,
        );
        void queryClient.invalidateQueries({ queryKey: ME_KEY });
        queryClient.removeQueries({ queryKey: ONBOARDING_KEY });
        return;
      }
      const nextStep = buildSteps(modules)[index + 1] ?? "generate";
      await api("/onboarding/step", {
        method: "POST",
        body: { step, data: stepData(step), nextStep },
      });
      if (nextStep === "generate") generationStarted.current = false;
      setDirection("next");
      setStep(nextStep);
    } catch (e) {
      setError(
        e instanceof ApiError && e.code === "invalid" ? "invalid" : "save",
      );
    } finally {
      setPending(false);
    }
  }

  function back() {
    if (asking) {
      if (pending) return;
      setDirection("back");
      setAsking(false);
      return;
    }
    const previous = steps[index - 1];
    if (!previous || pending) return;
    setError(null);
    // On ne revient jamais sur l'écran de génération : on saute à l'écran d'avant.
    const target =
      previous === "generate" ? (steps[index - 2] ?? previous) : previous;
    generationStarted.current = false;
    setDirection("back");
    setStep(target);
    void api("/onboarding/goto", {
      method: "POST",
      body: { step: target },
    }).catch(() => undefined);
  }

  const moduleName = (key: string) => lookup(t.registry, `${key}.name`) ?? key;
  const o = t.onboarding;
  const ask = useNotificationsT().ask;
  const { colors } = useTheme();
  const label = (
    group: "identity" | "aspirations" | "interests",
    key: string,
  ) => (t.options[group] as Record<string, string>)[key] ?? key;
  // Ce que l'utilisateur a répondu, mélangé par thème : l'entité l'avale pendant la génération.
  const morsels: Morsel[] = mingle([
    identity.identityTags.map((key) => ({
      label: label("identity", key),
      icon: UserIcon,
      tone: colors.accent,
    })),
    aspirations.map((key) => ({
      label: label("aspirations", key),
      icon: SparkIcon,
      tone: colors.budget,
    })),
    modules.map((key) => ({
      label: moduleName(key),
      icon: MODULES[key].icon,
      tone: colors[MODULES[key].tone],
    })),
    interests.map((key) => ({
      label: label("interests", key),
      icon: HeartIcon,
      tone: colors.sport,
    })),
    [
      ...(rhythm.chronotype
        ? [
            {
              label: t.options.chronotype[rhythm.chronotype],
              icon: rhythm.chronotype === "early" ? SunIcon : MoonIcon,
              tone: rhythm.chronotype === "early" ? colors.food : colors.read,
            },
          ]
        : []),
      {
        label: t.options.tone[tone].name,
        icon: SmileIcon,
        tone: colors.accent,
      },
    ],
  ]);
  const header = ((): { title: string; hint?: string } => {
    if (moduleStep) return { title: moduleName(moduleStep.key) };
    switch (step) {
      case "welcome":
        return { title: o.welcome.title };
      case "identity":
        return { title: o.identity.title, hint: o.identity.hint };
      case "identityDetail":
        return { title: o.identityDetail.title, hint: o.identityDetail.hint };
      case "aspirations":
        return {
          title: o.aspirations.title,
          hint:
            aspirations.length >= MAX_ASPIRATIONS
              ? format(o.aspirations.max, { max: MAX_ASPIRATIONS })
              : o.aspirations.hint,
        };
      case "interests":
        return { title: o.interests.title, hint: o.interests.hint };
      case "rhythm":
        return { title: o.rhythm.title, hint: o.rhythm.hint };
      case "tone":
        return { title: o.tone.title, hint: o.tone.hint };
      case "modules":
        return { title: o.modules.title, hint: o.modules.hint };
      case "generate":
        return { title: o.generating.title };
      default:
        return { title: o.reveal.title };
    }
  })();

  const welcome = step === "welcome";
  const centered = welcome || step === "generate";
  const skippable = isSkippable();
  const cta = welcome
    ? o.welcome.cta
    : asking
      ? ask.enable
      : step === "reveal"
        ? supported
          ? o.continue
          : o.finish
        : skippable
          ? o.skip
          : o.continue;
  const entering = (direction === "next" ? FadeInRight : FadeInLeft).duration(
    320,
  );
  const rise = (i: number) => FadeInDown.delay(90 + i * 70).duration(380);

  return (
    <View className="flex-1 bg-bg">
      <Backdrop tall={welcome} />

      <KeyboardAvoidingView className="flex-1" behavior="padding">
        {/* Barre du haut : retour, progression liquide, compteur (masquée sur l'accueil). */}
        <View style={{ paddingTop: insets.top + 8 }} className="px-5">
          {!welcome ? (
            <View className="h-12 flex-row items-center gap-3">
              {index > 0 && step !== "generate" ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={o.back}
                  onPress={back}
                  disabled={pending}
                  hitSlop={8}
                  className={pending ? "opacity-40" : ""}
                >
                  <BackBlob />
                </Pressable>
              ) : (
                <View className="w-11" />
              )}
              <ProgressBar value={index} max={steps.length - 1} />
              <Text
                className="w-11 text-right text-xs text-muted"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {format(o.counter, { current: index + 1, total: steps.length })}
              </Text>
            </View>
          ) : null}
        </View>

        <ScrollView
          ref={scrollRef}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingTop: 24,
            paddingBottom: 24,
            justifyContent: centered ? "center" : "flex-start",
          }}
        >
          <Animated.View
            key={asking ? "reminders" : step}
            entering={entering}
            className={`gap-8 ${centered ? "items-center" : ""}`}
          >
            {welcome ? (
              <Welcome />
            ) : step === "generate" ? (
              <Generating
                morsels={morsels}
                active={generating}
                done={finishing}
                failed={error === "generate"}
                onRetry={runGeneration}
              />
            ) : moduleStep ? (
              <ModuleHero
                name={header.title}
                label={o.moduleLabel}
                moduleKey={moduleStep.key}
                screen={moduleStep.screen}
                // Les champs de saisie ne comptent pas (sinon un sursaut par lettre).
                answered={JSON.stringify(
                  moduleAnswers[moduleStep.key] ?? {},
                  (key, value: unknown) =>
                    key === "avoid" || key === "savingsGoal"
                      ? undefined
                      : value,
                )}
              />
            ) : step === "reveal" && generated ? null : (
              <Animated.View
                entering={rise(0)}
                className={`gap-3 ${centered ? "items-center" : ""}`}
              >
                <Text
                  accessibilityRole="header"
                  className={`font-display tracking-tight text-fg ${centered ? "text-center text-[44px] leading-[56px]" : "text-[40px] leading-[51px]"}`}
                >
                  {header.title}
                </Text>
                {header.hint ? (
                  <Text
                    className={`text-soft ${centered ? "text-center text-lg" : "text-base"}`}
                  >
                    {header.hint}
                  </Text>
                ) : null}
              </Animated.View>
            )}

            {error ? (
              <Animated.View
                entering={FadeIn}
                className="rounded-2xl bg-danger/10 px-4 py-3"
              >
                <Text accessibilityRole="alert" className="text-sm text-danger">
                  {o.errors[error]}
                </Text>
              </Animated.View>
            ) : null}

            <Animated.View entering={rise(1)} className="gap-8 self-stretch">
              {step === "identity" ? (
                <IdentityField value={identity} onChange={setIdentity} />
              ) : null}
              {step === "identityDetail" ? (
                <IdentityDetailField value={identity} onChange={setIdentity} />
              ) : null}
              {step === "aspirations" ? (
                <AspirationsField
                  value={aspirations}
                  onChange={setAspirations}
                />
              ) : null}
              {step === "interests" ? (
                <InterestsField value={interests} onChange={setInterests} />
              ) : null}
              {step === "rhythm" ? (
                <RhythmField value={rhythm} onChange={setRhythm} />
              ) : null}
              {step === "tone" ? (
                <ToneField value={tone} onChange={setTone} />
              ) : null}
              {step === "modules" ? (
                <ModulesField value={modules} onChange={setModules} />
              ) : null}
              {moduleStep ? (
                <ModuleQuestions
                  moduleKey={moduleStep.key}
                  screen={moduleStep.screen}
                  answers={moduleAnswers[moduleStep.key] ?? {}}
                  onChange={(answers) =>
                    setModuleAnswers({
                      ...moduleAnswers,
                      [moduleStep.key]: answers,
                    })
                  }
                />
              ) : null}
              {asking ? (
                <AskReminders
                  habits={keptHabits.length}
                  time={morning ?? defaultTimes(rhythm.chronotype).briefTime}
                  onTimeChange={setMorning}
                />
              ) : step === "reveal" && generated ? (
                <Reveal
                  generated={generated}
                  keptHabits={keptHabits}
                  onHabitsChange={setKeptHabits}
                />
              ) : null}
            </Animated.View>
          </Animated.View>
        </ScrollView>

        {step !== "generate" ? (
          <BottomBar>
            {asking ? (
              <Button
                label={ask.later}
                variant="secondary"
                disabled={pending}
                onPress={() => void next()}
                className="mb-3"
              />
            ) : null}
            <LiquidButton
              label={cta}
              quiet={skippable}
              onPress={() => void next(false, asking)}
              disabled={!canContinue()}
              loading={pending}
            />
          </BottomBar>
        ) : null}
      </KeyboardAvoidingView>

      <GlassSheet open={confirmSkip} onClose={() => setConfirmSkip(false)}>
        <View className="items-center gap-4">
          <Entity size="md" />
          <Text className="font-display text-2xl text-fg">
            {o.identitySkip.title}
          </Text>
          <Text className="text-center text-base text-soft">
            {o.identitySkip.body}
          </Text>
        </View>
        <View className="gap-2">
          <Button
            label={o.identitySkip.choose}
            onPress={() => setConfirmSkip(false)}
          />
          <Button
            label={o.identitySkip.skip}
            variant="ghost"
            onPress={() => void next(true)}
          />
        </View>
      </GlassSheet>
    </View>
  );
}

/** Bas d'écran : le bouton principal, sous le contenu (rien ne recouvre le dégradé du fond). */
function BottomBar({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="px-5 pt-3"
      style={{ paddingBottom: bottomSpace(insets.bottom) }}
    >
      {children}
    </View>
  );
}

/** Retour : une goutte verte qui ondule, la flèche fixe par-dessus. */
function BackBlob() {
  const { colors } = useTheme();
  return (
    <Entity size={44} gradient={[colors.accent, colors.accent, colors.accent]}>
      <ArrowLeftIcon size={20} color={colors.onAccent} strokeWidth={2.2} />
    </Entity>
  );
}

/** Progression liquide : la barre se remplit avec un ressort. */
function ProgressBar({ value, max }: { value: number; max: number }) {
  const [width, setWidth] = useState(0);
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.set(
      withSpring(max > 0 ? value / max : 0, { damping: 18, stiffness: 120 }),
    );
  }, [value, max, fill]);
  const { colors } = useTheme();
  // Tout le style ici : sur Android, classes + style animé → classes perdues.
  const style = useAnimatedStyle(() => ({
    width: Math.max(8, fill.get() * width),
    height: "100%",
    borderRadius: 999,
    backgroundColor: colors.accent,
  }));
  return (
    <View
      className="h-2 flex-1 overflow-hidden rounded-full bg-fg/10"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max, now: value }}
    >
      <Animated.View style={style} />
    </View>
  );
}

/** En-tête d'un écran de module : bulle du module, nom, segments de progression dans le module. */
function ModuleHero({
  name,
  label,
  moduleKey,
  screen,
  answered,
}: {
  name: string;
  label: string;
  moduleKey: keyof typeof MODULES;
  screen: number;
  /** Change à chaque réponse : la bulle du module l'avale. */
  answered: string;
}) {
  const { colors } = useTheme();
  const gulp = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    gulp.set(
      withSequence(
        withTiming(1, { duration: 120, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 6, stiffness: 180 }),
      ),
    );
  }, [answered, gulp]);
  const body = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 + gulp.get() * 0.16 },
      { scaleY: 1 + gulp.get() * 0.1 },
      { rotate: `${gulp.get() * 7}deg` },
    ],
  }));
  const module = MODULES[moduleKey];
  const screens = module.screens.length;
  const tone = colors[module.tone];
  return (
    <Animated.View entering={FadeInDown.duration(380)} className="gap-5">
      <View className="flex-row items-center gap-4">
        <Animated.View style={body}>
          <BubbleIcon tone={module.tone} icon={module.icon} size={64} />
        </Animated.View>
        <View className="flex-1">
          <Text
            className={`font-semibold text-xs uppercase tracking-[2.4px] ${TONE_TEXT[module.tone]}`}
          >
            {label}
          </Text>
          <Text
            accessibilityRole="header"
            className="font-display text-[40px] leading-[51px] tracking-tight text-fg"
          >
            {name}
          </Text>
        </View>
      </View>
      {/* Progression dans le module : écran en cours allongé, écrans faits estompés. */}
      <View className="flex-row gap-1.5">
        {Array.from({ length: screens }, (_, i) => (
          <View
            key={i}
            className={`h-1.5 rounded-full ${i === screen ? "w-8" : "w-3"} ${i > screen ? "bg-fg/15" : ""}`}
            style={
              i <= screen
                ? { backgroundColor: tone, opacity: i === screen ? 1 : 0.4 }
                : undefined
            }
          />
        ))}
      </View>
    </Animated.View>
  );
}

/** Couleur de texte de chaque module (chaînes complètes pour NativeWind). */
const TONE_TEXT = {
  read: "text-read",
  food: "text-food",
  trip: "text-trip",
  sport: "text-sport",
  routine: "text-routine",
  budget: "text-budget",
  mental: "text-mental",
  sleep: "text-sleep",
  pets: "text-pets",
  couple: "text-couple",
} as const;

/** Une réponse de chaque thème à tour de rôle. */
function mingle(groups: Morsel[][]): Morsel[] {
  const longest = Math.max(...groups.map((group) => group.length));
  return Array.from({ length: longest }, (_, i) =>
    groups.flatMap((group) => group.slice(i, i + 1)),
  ).flat();
}

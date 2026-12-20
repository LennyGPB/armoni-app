import * as Haptics from "expo-haptics";
import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
  type TextInput,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg from "react-native-svg";

import { AuthField } from "@/auth/auth-field";
import { BrainScene } from "@/auth/brain-scene";
import { AuthHost } from "@/auth/host";
import { PasswordBeads } from "@/auth/password-beads";
import { useT } from "@/i18n";
import { authErrorCode, useAuth } from "@/lib/auth";
import { PREF_KEYS, readPref, writePref } from "@/lib/prefs";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { bottomSpace } from "@/ui/bottom-space";
import { mix } from "@/ui/bubble-icon";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import {
  AppleLogo,
  ArrowLeftIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleLogo,
  LockIcon,
  MailIcon,
} from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { GAP } from "@/ui/gap";
import { Thread } from "@/ui/threads";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

type Mode = "signIn" | "signUp";

/**
 * Connexion en deux temps : l'accueil (l'entité reliée à ses modules, créer un compte ou se
 * connecter, Apple et Google), puis l'email et le mot de passe, bouton posé sur le clavier.
 */
export default function SignInScreen() {
  const t = useT();
  const { signInWithApple, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<Mode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const message = (code: string) =>
    (t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.unknown;

  async function run(action: () => Promise<void>) {
    setError(null);
    setPending(true);
    try {
      await action();
    } catch (e) {
      const code = authErrorCode(e);
      if (code !== "canceled") setError(message(code));
    } finally {
      setPending(false);
    }
  }

  function go(next: Mode | null) {
    setError(null);
    setMode(next);
  }

  // Retour du téléphone : de l'email à l'accueil, pas hors de l'app.
  useEffect(() => {
    if (!mode) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setError(null);
      setMode(null);
      return true;
    });
    return () => sub.remove();
  }, [mode]);

  return (
    <View className="flex-1 bg-bg">
      <Backdrop />
      {mode ? (
        <EmailStep
          mode={mode}
          onMode={go}
          run={run}
          error={error}
          setError={setError}
          pending={pending}
        />
      ) : (
        <Landing
          onMode={go}
          onApple={() =>
            // Android : pas encore de connexion Apple.
            process.env.EXPO_OS === "ios"
              ? void run(signInWithApple)
              : setError(t.auth.errors.apple_not_configured)
          }
          onGoogle={() => void run(signInWithGoogle)}
          error={error}
          pending={pending}
        />
      )}
    </View>
  );
}

function Landing({
  onMode,
  onApple,
  onGoogle,
  error,
  pending,
}: {
  onMode: (mode: Mode) => void;
  onApple: () => void;
  onGoogle: () => void;
  error: string | null;
  pending: boolean;
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [first, ...rest] = t.auth.tagline.split("\n");
  return (
    <View
      className="flex-1 px-5"
      style={{
        paddingTop: insets.top + 12,
        paddingBottom: bottomSpace(insets.bottom),
      }}
    >
      <View className="flex-1 items-center justify-center gap-8">
        {/* Petits écrans : la scène cède la place aux boutons. */}
        <BrainScene scale={Math.min(1.08, Math.max(0.62, height / 860))} />
        <Animated.View
          entering={FadeInDown.delay(150).duration(450)}
          className="items-center gap-1"
        >
          <Text
            accessibilityRole="header"
            className="font-display text-[48px] leading-[61px] tracking-tight text-fg"
          >
            Armoni
          </Text>
          <Text className="text-center font-display-regular text-2xl leading-8 tracking-tight text-accent">
            {first}
          </Text>
          <Text className="text-center text-base leading-6 text-soft">
            {rest.join(" ")}
          </Text>
        </Animated.View>
      </View>

      <Animated.View
        entering={FadeInDown.delay(300).duration(450)}
        className="gap-3"
      >
        {error ? <ErrorText text={error} /> : null}
        <SocialPair onApple={onApple} onGoogle={onGoogle} disabled={pending} />
        <View className="h-1" />
        <Button
          variant="secondary"
          label={t.auth.haveAccount}
          disabled={pending}
          onPress={() => onMode("signIn")}
        />
        <LiquidButton
          label={t.auth.signUp}
          disabled={pending}
          onPress={() => onMode("signUp")}
        />
      </Animated.View>
    </View>
  );
}

const SOCIAL = 56;
const SOCIAL_GAP = 28;

/** Apple et Google : deux gouttes reliées. */
function SocialPair({
  onApple,
  onGoogle,
  disabled,
}: {
  onApple: () => void;
  onGoogle: () => void;
  disabled: boolean;
}) {
  const t = useT();
  const { colors } = useTheme();
  const width = SOCIAL * 2 + SOCIAL_GAP;
  return (
    <View className="flex-row self-center" style={{ width, gap: SOCIAL_GAP }}>
      <Svg
        width={width}
        height={SOCIAL}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        <Thread
          from={{ x: SOCIAL / 2, y: SOCIAL / 2 }}
          to={{ x: width - SOCIAL / 2, y: SOCIAL / 2 }}
          color={mix(colors.bg, colors.accent, 0.4)}
          width={8}
        />
      </Svg>
      <SocialDrop label={t.auth.apple} onPress={onApple} disabled={disabled}>
        <AppleLogo size={24} color={colors.fg} />
      </SocialDrop>
      <SocialDrop label={t.auth.google} onPress={onGoogle} disabled={disabled}>
        <GoogleLogo size={22} />
      </SocialDrop>
    </View>
  );
}

function SocialDrop({
  label,
  onPress,
  disabled,
  children,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      className="items-center justify-center rounded-full border border-fg/12 bg-bg active:bg-surface"
      style={{ width: SOCIAL, height: SOCIAL }}
    >
      {children}
    </Pressable>
  );
}

function EmailStep({
  mode,
  onMode,
  run,
  error,
  setError,
  pending,
}: {
  mode: Mode;
  onMode: (mode: Mode | null) => void;
  run: (action: () => Promise<void>) => Promise<void>;
  error: string | null;
  setError: (error: string | null) => void;
  pending: boolean;
}) {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();
  const creating = mode === "signUp";
  const [email, setEmail] = useState(() =>
    creating ? "" : (readPref(PREF_KEYS.lastEmail) ?? ""),
  );
  const [known] = useState(email !== "");
  const [field, setField] = useState<"email" | "password" | null>(null);
  const typing = useKeyboardOpen();
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailOk = EMAIL.test(email.trim());
  const passwordOk = creating
    ? password.length >= MIN_PASSWORD
    : password.length > 0;
  const ready = emailOk && passwordOk;
  const Eye = shown ? EyeOffIcon : EyeIcon;

  function submit() {
    if (pending) return;
    const value = email.trim().toLowerCase();
    if (!EMAIL.test(value)) return setError(t.auth.errors.invalid_email);
    if (!password) return passwordRef.current?.focus();
    if (creating && password.length < MIN_PASSWORD)
      return setError(t.auth.errors.weak_password);
    void run(async () => {
      await (creating ? signUp(value, password) : signIn(value, password));
      writePref(PREF_KEYS.lastEmail, value);
    });
  }

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-5 pb-4"
        contentContainerStyle={{ paddingTop: insets.top + 12 }}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.auth.back}
          hitSlop={8}
          disabled={pending}
          onPress={() => onMode(null)}
          className="self-start active:opacity-80"
        >
          <Entity
            size={44}
            fixed
            still
            gradient={[colors.accent, colors.accent, colors.accent]}
          >
            <ArrowLeftIcon
              size={20}
              color={colors.onAccent}
              strokeWidth={2.2}
            />
          </Entity>
        </Pressable>

        <View className="grow justify-center gap-7">
          <View className="items-center gap-4">
            <AuthHost
              state={ready ? "ready" : (field ?? "idle")}
              filled={Number(emailOk) + Number(passwordOk)}
              error={error}
              compact={typing}
            />
            <Animated.View
              key={mode}
              entering={FadeIn.duration(300)}
              className="items-center gap-1"
            >
              <Text
                accessibilityRole="header"
                className="text-center font-display text-[34px] leading-[43px] tracking-tight text-fg"
              >
                {creating ? t.auth.welcome : t.auth.welcomeBack}
              </Text>
              {typing ? null : (
                <Text className="text-center text-base text-soft">
                  {creating ? t.auth.subtitleUp : t.auth.subtitleIn}
                </Text>
              )}
            </Animated.View>
          </View>

          <Animated.View entering={FadeInDown.delay(80).duration(380)}>
            <AuthField
              label={t.auth.email}
              icon={MailIcon}
              valid={emailOk}
              onFocus={() => setField("email")}
              onBlur={() => setField(null)}
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setError(null);
              }}
              autoFocus={!known}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              maxLength={254}
            />
            <View style={{ height: GAP }} />
            <AuthField
              ref={passwordRef}
              label={creating ? t.auth.newPassword : t.auth.password}
              icon={LockIcon}
              valid={creating && passwordOk}
              autoFocus={known}
              onFocus={() => setField("password")}
              onBlur={() => setField(null)}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              secureTextEntry={!shown}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={creating ? "new-password" : "current-password"}
              textContentType={creating ? "newPassword" : "password"}
              returnKeyType="go"
              onSubmitEditing={submit}
              maxLength={128}
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    shown ? t.auth.hidePassword : t.auth.showPassword
                  }
                  hitSlop={12}
                  onPress={() => setShown(!shown)}
                >
                  <Eye size={22} color={colors.muted} />
                </Pressable>
              }
            />
            {creating ? (
              <View className="pt-4">
                <PasswordBeads
                  length={password.length}
                  min={MIN_PASSWORD}
                  label={passwordOk ? t.auth.goodPassword : t.auth.minPassword}
                />
              </View>
            ) : null}
          </Animated.View>

          {error ? <ErrorText text={error} /> : null}

          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            disabled={pending}
            onPress={() => onMode(creating ? "signIn" : "signUp")}
            className="self-center"
          >
            <Text className="font-medium text-sm text-accent">
              {creating ? t.auth.toSignIn : t.auth.toSignUp}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      <Footer>
        <LiquidButton
          label={creating ? t.auth.signUp : t.auth.signIn}
          onPress={submit}
          loading={pending}
          disabled={!ready}
        />
      </Footer>
    </KeyboardAvoidingView>
  );
}

/** Pied collé en bas : zone de navigation du téléphone, ou juste de l'air au-dessus du clavier. */
function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  return (
    <View
      className="px-5 pt-3"
      style={{ paddingBottom: typing ? 16 : bottomSpace(insets.bottom) }}
    >
      {children}
    </View>
  );
}

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

function ErrorText({ text }: { text: string }) {
  return (
    <Animated.View
      entering={FadeIn}
      className="self-center rounded-full bg-danger/10 px-5 py-2.5"
    >
      <Text
        accessibilityRole="alert"
        className="text-center text-sm text-danger"
      >
        {text}
      </Text>
    </Animated.View>
  );
}

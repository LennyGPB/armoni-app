import * as AppleAuthentication from "expo-apple-authentication";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { authErrorCode, useAuth } from "@/lib/auth";
import { useTheme } from "@/theme/theme";
import { Backdrop } from "@/ui/backdrop";
import { Button } from "@/ui/button";
import { Entity } from "@/ui/entity";
import { AppleLogo, GoogleLogo } from "@/ui/icons";
import { TextField, type TextFieldRef } from "@/ui/text-field";
import { LiquidButton } from "@/ui/liquid-button";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Connexion : Apple, Google, ou email + mot de passe (connexion et inscription sur le même écran). */
export default function SignInScreen() {
  const t = useT();
  const { colors, scheme } = useTheme();
  const { signIn, signUp, signInWithApple } = useAuth();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"email" | "apple" | null>(null);
  const passwordRef = useRef<TextFieldRef>(null);

  const message = (code: string) =>
    (t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.unknown;

  async function run(kind: "email" | "apple", action: () => Promise<void>) {
    setError(null);
    setPending(kind);
    try {
      await action();
    } catch (e) {
      const code = authErrorCode(e);
      if (code !== "canceled") setError(message(code));
    } finally {
      setPending(null);
    }
  }

  function submit() {
    const value = email.trim().toLowerCase();
    if (!EMAIL.test(value)) return setError(t.auth.errors.invalid_email);
    if (mode === "signUp" && password.length < 8)
      return setError(t.auth.errors.weak_password);
    void run("email", () =>
      mode === "signIn" ? signIn(value, password) : signUp(value, password),
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <Backdrop />
      <SafeAreaView className="flex-1">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1"
        >
          <ScrollView
            contentContainerClassName="flex-grow justify-center px-5 py-10"
            keyboardShouldPersistTaps="handled"
          >
            {/* Carte bulle (comme la page de connexion du web). */}
            <View className="gap-8 rounded-[32px] rounded-bl-[10px] border border-fg/8 bg-surface px-6 py-8">
              <Animated.View
                entering={FadeIn.duration(500)}
                className="items-center gap-5"
              >
                <Entity size="lg" lively />
                <View className="items-center gap-2">
                  <Text className="font-display text-3xl tracking-tight text-fg">
                    Armoni
                  </Text>
                  <Text className="text-center text-base leading-6 text-soft">
                    {t.auth.tagline}
                  </Text>
                </View>
              </Animated.View>

              <Animated.View
                entering={FadeInDown.delay(120).duration(420)}
                className="gap-3"
              >
                {Platform.OS === "ios" ? (
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={
                      AppleAuthentication.AppleAuthenticationButtonType.CONTINUE
                    }
                    buttonStyle={
                      scheme === "dark"
                        ? AppleAuthentication.AppleAuthenticationButtonStyle
                            .WHITE
                        : AppleAuthentication.AppleAuthenticationButtonStyle
                            .BLACK
                    }
                    cornerRadius={28}
                    style={{ height: 56, opacity: pending ? 0.5 : 1 }}
                    onPress={() => void run("apple", signInWithApple)}
                  />
                ) : (
                  <Button
                    variant="secondary"
                    label={t.auth.apple}
                    icon={<AppleLogo color={colors.fg} />}
                    onPress={() => setError(t.auth.errors.apple_not_configured)}
                  />
                )}
                <Button
                  variant="secondary"
                  label={t.auth.google}
                  icon={<GoogleLogo />}
                  onPress={() => setError(t.auth.errors.google_not_configured)}
                />
              </Animated.View>

              <Animated.View
                entering={FadeInDown.delay(200).duration(420)}
                className="gap-4"
              >
                <View className="flex-row items-center gap-4">
                  <View className="h-px flex-1 bg-fg/8" />
                  <Text className="text-xs uppercase tracking-[1.5px] text-muted">
                    {t.auth.or}
                  </Text>
                  <View className="h-px flex-1 bg-fg/8" />
                </View>
                <TextField
                  label={t.auth.email}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  maxLength={254}
                />
                <TextField
                  ref={passwordRef}
                  label={t.auth.password}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete={
                    mode === "signIn" ? "current-password" : "new-password"
                  }
                  textContentType={
                    mode === "signIn" ? "password" : "newPassword"
                  }
                  returnKeyType="go"
                  onSubmitEditing={submit}
                  maxLength={128}
                />
                {error ? (
                  <Animated.View
                    entering={FadeIn}
                    className="rounded-[22px] rounded-bl-[8px] bg-danger/10 px-4 py-3"
                  >
                    <Text
                      accessibilityRole="alert"
                      className="text-sm text-danger"
                    >
                      {error}
                    </Text>
                  </Animated.View>
                ) : null}
                <LiquidButton
                  label={mode === "signIn" ? t.auth.signIn : t.auth.signUp}
                  onPress={submit}
                  loading={pending === "email"}
                  disabled={pending !== null || !email || !password}
                />
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    setError(null);
                    setMode(mode === "signIn" ? "signUp" : "signIn");
                  }}
                  className="items-center py-2"
                >
                  <Text className="font-medium text-sm text-accent">
                    {mode === "signIn" ? t.auth.toSignUp : t.auth.toSignIn}
                  </Text>
                </Pressable>
              </Animated.View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

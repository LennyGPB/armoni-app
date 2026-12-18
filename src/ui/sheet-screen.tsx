import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { useTheme } from "@/theme/theme";

import { bottomSpace } from "./bottom-space";

/**
 * Écran en feuille du bas (dump, check-in), à présenter en `transparentModal`. Même allure que
 * `GlassSheet`. Posée sur le clavier, elle rétrécit au lieu de monter (la feuille native
 * d'Android, elle, se décale de toute la hauteur du clavier).
 * `tall` : hauteur fixe aux trois quarts ; sinon, celle du contenu.
 */
export function SheetScreen({
  tall = false,
  children,
  footer,
}: {
  tall?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setTyping(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, justifyContent: "flex-end" }}
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(0,0,0,0.5)",
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.common.close}
          onPress={() => router.back()}
          style={{ flex: 1 }}
        />
      </Animated.View>
      <Animated.View
        entering={SlideInDown.duration(260)}
        style={{
          flexShrink: 1,
          height: tall ? height * 0.75 : undefined,
          marginTop: insets.top + 24,
          overflow: "hidden",
          backgroundColor: colors.bg,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          borderTopWidth: 1,
          borderColor: `${colors.fg}1f`,
        }}
      >
        <View
          style={{
            alignSelf: "center",
            width: 40,
            height: 5,
            borderRadius: 3,
            marginTop: 10,
            backgroundColor: colors.muted,
            opacity: 0.4,
          }}
        />
        <View style={{ flexShrink: 1, flexGrow: tall ? 1 : 0 }}>
          {children}
        </View>
        {footer ? (
          <View
            className="px-6 pt-3"
            style={{ paddingBottom: typing ? 16 : bottomSpace(insets.bottom) }}
          >
            {footer}
          </View>
        ) : null}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

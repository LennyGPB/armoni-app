import { BlurView } from "expo-blur";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
} from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/theme";

/**
 * Feuille en verre dépoli qui monte du bas, sur un fond flouté (D.A. « glassmorphism »).
 * Toucher le fond la ferme.
 */
export function GlassSheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const { scheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Animated.View entering={FadeIn.duration(200)} style={{ flex: 1 }}>
          <BlurView
            intensity={30}
            tint={scheme}
            style={{ position: "absolute", inset: 0 }}
          />
          <Pressable
            accessibilityLabel="Fermer"
            onPress={onClose}
            style={{ flex: 1 }}
          />
          <Animated.View
            entering={SlideInDown.springify().damping(20).stiffness(180)}
            className="mx-3 overflow-hidden rounded-4xl border border-fg/10"
            style={{ marginBottom: Math.max(insets.bottom, 12) }}
          >
            <BlurView
              intensity={60}
              tint={scheme}
              style={{ position: "absolute", inset: 0 }}
            />
            <View className="gap-5 bg-bg/70 p-6">{children}</View>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

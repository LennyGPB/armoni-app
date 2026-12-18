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
import { bottomSpace } from "@/ui/bottom-space";

/**
 * Feuille du bas classique : collée au bas de l'écran, opaque, coins du haut arrondis,
 * poignée, voile sombre derrière. Glissade simple (sans rebond). Toucher le voile la ferme.
 * (Nom historique : plus de verre dépoli.)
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
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Animated.View
          entering={FadeIn.duration(200)}
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.4)",
          }}
        />
        <Pressable
          accessibilityLabel="Fermer"
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <Animated.View
          entering={SlideInDown.duration(260)}
          // Clavier ouvert : la feuille rétrécit (son contenu défile) au lieu de dépasser en haut.
          style={{
            flexShrink: 1,
            marginTop: insets.top + 24,
            backgroundColor: colors.bg,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingBottom: bottomSpace(insets.bottom),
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
          <View className="shrink gap-5 px-6 pt-4">{children}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

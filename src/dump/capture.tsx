import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import Svg from "react-native-svg";

import { useCaptureT } from "@/i18n/capture-messages";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { Entity } from "@/ui/entity";
import {
  CameraIcon,
  CloseIcon,
  GlobeIcon,
  PictureIcon,
  type IconComponent,
} from "@/ui/icons";
import { Thread } from "@/ui/threads";

import type { SharedLink } from "./page";
import type { Photo } from "./photo";

const SIDE = 50;
/** Du centre d'une petite bulle à l'autre, et hauteur du centre du bouton vocal. */
const SPREAD = 232;
const AXIS = 54;

/** Une photo prise, la voix, une photo choisie : trois gouttes sur le même fil. */
export function CaptureRow({
  onPick,
  children,
}: {
  onPick: (from: "camera" | "library") => void;
  /** Le bouton vocal, s'il existe. */
  children: ReactNode;
}) {
  const t = useCaptureT();
  const { colors } = useTheme();
  const width = SPREAD + SIDE;
  return (
    <View className="items-center">
      <View
        pointerEvents="none"
        style={{
          position: children ? "absolute" : "relative",
          top: 0,
          width,
          height: AXIS * 2,
        }}
      >
        <Svg width={width} height={AXIS * 2}>
          {[SIDE / 2, width / 2].map((x) => (
            <Thread
              key={x}
              from={{ x, y: AXIS }}
              to={{ x: x + SPREAD / 2, y: AXIS }}
              color={colors.accent}
              bend={10}
            />
          ))}
        </Svg>
      </View>
      {children}
      <Side
        left
        label={t.camera}
        icon={CameraIcon}
        onPress={() => onPick("camera")}
      />
      <Side
        label={t.library}
        icon={PictureIcon}
        onPress={() => onPick("library")}
      />
    </View>
  );
}

function Side({
  left = false,
  label,
  icon,
  onPress,
}: {
  left?: boolean;
  label: string;
  icon: IconComponent;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={{
        position: "absolute",
        top: AXIS - SIDE / 2,
        left: "50%",
        marginLeft: (left ? -SPREAD : SPREAD) / 2 - SIDE / 2,
      }}
    >
      <BubbleIcon tone="entity" icon={icon} size={SIDE} />
    </Pressable>
  );
}

/** Forme de goutte d'une photo. */
const drop = (size: number) => ({
  width: size,
  height: size,
  borderTopLeftRadius: size * 0.46,
  borderTopRightRadius: size * 0.36,
  borderBottomRightRadius: size * 0.44,
  borderBottomLeftRadius: size * 0.38,
});

/** Ce qui est joint à la note, avec une croix pour l'enlever. */
export function Attached({
  photo,
  link,
  onRemove,
}: {
  photo: Photo | null;
  link: SharedLink | null;
  onRemove: () => void;
}) {
  const t = useCaptureT();
  const { colors } = useTheme();
  return (
    <Animated.View
      entering={FadeIn}
      className="flex-row items-center gap-4 pb-1"
    >
      {photo ? (
        <Image source={photo.uri} contentFit="cover" style={drop(88)} />
      ) : link ? (
        <>
          <BubbleIcon tone="entity" icon={GlobeIcon} size={44} />
          <Text
            numberOfLines={2}
            className="flex-1 text-base font-medium text-fg"
          >
            {link.title ?? link.url}
          </Text>
        </>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.remove}
        onPress={onRemove}
        hitSlop={10}
        className="size-10 items-center justify-center rounded-full active:opacity-60"
      >
        <CloseIcon size={18} color={colors.muted} />
      </Pressable>
    </Animated.View>
  );
}

/** L'attente : Armoni penché sur la photo. */
export function Looking({ photo }: { photo: Photo }) {
  return (
    <View>
      <Image source={photo.uri} contentFit="cover" style={drop(184)} />
      <View style={{ position: "absolute", right: -22, bottom: -18 }}>
        <Entity size={76} lively />
      </View>
    </View>
  );
}

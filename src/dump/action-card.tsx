import { Image } from "expo-image";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutLeft,
  LinearTransition,
} from "react-native-reanimated";

import { MODULES } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import {
  CheckIcon,
  CloseIcon,
  ListIcon,
  SmileIcon,
  type IconComponent,
} from "@/ui/icons";

import { BUBBLE } from "./chip";
import { icu, useDumpT, type DumpAction } from "./model";

/** Icône d'une action : celle de son module, sinon selon l'outil (tâche, note, profil). */
function iconOf(action: DumpAction): IconComponent {
  if (action.module) return MODULES[action.module].icon;
  if (action.tool === "createNote") return ListIcon;
  if (action.tool === "suggestProfileUpdate") return SmileIcon;
  return CheckIcon;
}

/**
 * Une action comprise : le résumé, et c'est tout. Toucher la carte pour corriger,
 * la croix pour l'écarter. Une suggestion de profil a un contour en pointillés.
 */
export function ActionCard({
  action,
  index,
  onEdit,
  onRemove,
}: {
  action: DumpAction;
  index: number;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const t = useDumpT();
  const { colors } = useTheme();
  const suggestion = action.tool === "suggestProfileUpdate";
  const cover =
    typeof action.args.cover === "string" ? action.args.cover : null;
  const reason =
    suggestion && typeof action.args.reason === "string"
      ? action.args.reason
      : null;
  // Une recette : de quoi juger d'un coup d'œil (le reste en touchant la carte).
  const ingredients =
    action.tool === "saveRecipe" && Array.isArray(action.args.ingredients)
      ? (action.args.ingredients as { name: string }[])
          .map((i) => i.name)
          .join(", ")
      : null;
  const caption = suggestion
    ? t.suggestionTitle
    : action.module && t.moduleNames[action.module] !== t.tools[action.tool]
      ? `${t.moduleNames[action.module]} · ${t.tools[action.tool]}`
      : t.tools[action.tool];

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 60)
        .springify()
        .damping(18)}
      exiting={FadeOutLeft.duration(180)}
      layout={LinearTransition.springify().damping(20)}
    >
      <View
        className={`flex-row items-center border pr-2 ${
          suggestion
            ? "border-dashed border-accent/50 bg-accent/5"
            : "border-fg/8 bg-surface"
        }`}
        style={BUBBLE}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={icu(t.editAction, { summary: action.summary })}
          onPress={onEdit}
          className="flex-1 flex-row items-center gap-3.5 p-3.5"
        >
          {cover ? (
            <Image
              source={cover}
              contentFit="cover"
              style={{ width: 40, height: 58, borderRadius: 8 }}
              transition={200}
            />
          ) : (
            <BubbleIcon
              tone={action.module ? MODULES[action.module].tone : "entity"}
              icon={iconOf(action)}
              size={44}
            />
          )}
          <View className="flex-1 gap-0.5">
            <Text className="text-xs text-muted">{caption}</Text>
            <Text className="font-medium text-base text-fg">
              {action.summary}
            </Text>
            {ingredients ? (
              <Text numberOfLines={2} className="text-sm text-soft">
                {ingredients}
              </Text>
            ) : null}
            {reason ? (
              <Text className="text-sm italic text-soft">{reason}</Text>
            ) : null}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={icu(t.deleteAction, { summary: action.summary })}
          onPress={onRemove}
          hitSlop={10}
          className="h-9 w-9 items-center justify-center rounded-full"
        >
          <CloseIcon size={18} color={colors.muted} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

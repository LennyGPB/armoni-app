import { Pressable, Text, View } from "react-native";

import { useBrainT } from "@/i18n/brain-messages";
import { MODULES, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BrainIcon } from "@/ui/icons";

import { suggestionText, type Suggestion } from "./model";

/** Le module dont parle une question (absent : le cerveau en général). */
const MODULE_OF: Partial<Record<Suggestion["key"], ModuleKey>> = {
  budgetWeek: "BUDGET",
  spentRestaurants: "BUDGET",
  workoutsMonth: "SPORT",
  tonight: "FOOD",
  whatToRead: "READING",
  whenRead: "READING",
  nextBook: "READING",
  habitStreak: "ROUTINES",
  tripPrep: "TRAVEL",
};

/** Questions toutes prêtes : une pilule chacune, l'icône à la couleur de son module. */
export function Suggestions({
  items,
  onAsk,
}: {
  items: Suggestion[];
  onAsk: (question: string) => void;
}) {
  const t = useBrainT().brain;
  const { colors } = useTheme();
  return (
    <View className="flex-row flex-wrap justify-center gap-2.5">
      {items.map((item) => {
        const text = suggestionText(t.suggestions, item);
        const key = MODULE_OF[item.key];
        const def = key ? MODULES[key] : null;
        const Icon = def?.icon ?? BrainIcon;
        return (
          <Pressable
            key={text}
            accessibilityRole="button"
            onPress={() => onAsk(text)}
            className="h-12 max-w-full flex-row items-center gap-2.5 rounded-full border border-fg/12 px-4 active:opacity-70"
          >
            <Icon
              size={18}
              color={def ? colors[def.tone] : colors.accent}
              strokeWidth={2}
            />
            <Text
              numberOfLines={1}
              className="shrink font-medium text-[15px] text-fg"
            >
              {text}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { useTheme } from "@/theme/theme";
import { ChevronDownIcon } from "@/ui/icons";
import { ThreadList } from "@/ui/thread-list";

import { fmt, target, type Exercise } from "./model";

/** Le programme d'une séance : chaque exercice et son objectif ; un tap montre comment faire. */
export function ExerciseList({ exercises }: { exercises: Exercise[] }) {
  const t = useSportT();
  const own = useSportSessionT();
  const { colors } = useTheme();
  /** Exercice déplié (exécution, repos) : un seul à la fois. */
  const [open, setOpen] = useState<number | null>(null);
  return (
    <ThreadList
      color={colors.sport}
      items={exercises.map((e, i) => ({
        key: `${i}-${e.key}`,
        accessibilityLabel: fmt(own.details, { name: e.name }),
        onPress: () => setOpen(open === i ? null : i),
        content: (
          <View className="gap-1">
            <View className="flex-row items-center gap-2">
              <Text className="flex-1 font-medium text-base text-fg">
                {e.name}
              </Text>
              <Text className="font-display text-sm text-sport">
                {target(e)}
              </Text>
              <View
                style={{
                  transform: [{ rotate: open === i ? "180deg" : "0deg" }],
                }}
              >
                <ChevronDownIcon size={14} color={colors.muted} />
              </View>
            </View>
            {open === i ? (
              <Animated.View entering={FadeIn.duration(200)}>
                <Text className="text-sm leading-5 text-muted">
                  {[e.description, fmt(t.program.rest, { seconds: e.restSec })]
                    .filter(Boolean)
                    .join("\n")}
                </Text>
              </Animated.View>
            ) : null}
          </View>
        ),
      }))}
    />
  );
}

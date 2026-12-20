import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { useBrainT } from "@/i18n/brain-messages";
import { TILE_HEIGHT, TILE_WIDTH, TileSlider } from "@/modules/cards";
import { MODULES, type ModuleKey } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";
import { BubbleIcon } from "@/ui/bubble-icon";
import { BrainIcon } from "@/ui/icons";

import type { BrainPage } from "./model";

/** Mots qui trahissent le module d'une question (FR et EN). L'API ne le dit pas. */
const HINTS: [ModuleKey, RegExp][] = [
  [
    "BUDGET",
    /d[ée]pens|budget|argent|€|resto|abonnement|[ée]pargn|spen|money|saving/i,
  ],
  [
    "FOOD",
    /mange|repas|d[îi]ner|d[ée]jeuner|recette|courses|cuisin|eat|meal|recipe|dinner|grocer/i,
  ],
  ["READING", /livre|lire|lecture|lu |book|read/i],
  [
    "SPORT",
    /s[ée]ance|sport|muscu|courir|course à pied|entra[îi]n|workout|run|gym|train/i,
  ],
  ["TRAVEL", /voyage|vacances|trip|travel|valise|vol |flight|holiday/i],
  ["ROUTINES", /habitude|routine|s[ée]rie|habit|streak/i],
  ["SLEEP", /sommeil|dormi|nuit|sleep|night/i],
  ["MENTAL", /humeur|stress|moral|mood|anxi/i],
  ["PETS", /chien|chat|v[ée]to|animal|dog|cat|vet|pet/i],
  [
    "COUPLE",
    /couple|copine|copain|chéri|anniversaire|date|partner|girlfriend|boyfriend/i,
  ],
];

const guess = (title: string) =>
  HINTS.find(([, words]) => words.test(title))?.[0] ?? null;

/** « Aujourd'hui », « Hier », puis la date. */
function when(iso: string, t: { today: string; yesterday: string }) {
  const date = new Date(iso);
  const day = new Date();
  if (date.toDateString() === day.toDateString()) return t.today;
  day.setDate(day.getDate() - 1);
  if (date.toDateString() === day.toDateString()) return t.yesterday;
  return new Intl.DateTimeFormat(deviceLocale, {
    day: "numeric",
    month: "long",
  }).format(date);
}

/** Les conversations en tuiles à faire glisser, à la couleur du module dont elles parlent. */
export function ConversationTiles({
  items,
}: {
  items: BrainPage["conversations"];
}) {
  const t = useBrainT().brain;
  const { colors } = useTheme();
  return (
    <TileSlider>
      {items.map((c) => {
        const key = guess(c.title);
        const def = key ? MODULES[key] : null;
        const tone = def ? colors[def.tone] : colors.accent;
        return (
          <Pressable
            key={c.id}
            accessibilityRole="link"
            accessibilityLabel={c.title}
            onPress={() =>
              router.push({
                pathname: "/brain/[conversationId]",
                params: { conversationId: c.id },
              })
            }
            className="justify-between rounded-4xl p-4 active:opacity-80"
            style={{
              width: TILE_WIDTH,
              height: TILE_HEIGHT,
              borderWidth: 1,
              borderColor: `${tone}55`,
            }}
          >
            <View className="flex-row items-start justify-between">
              <BubbleIcon
                tone={def?.tone ?? "entity"}
                icon={def?.icon ?? BrainIcon}
                size={40}
              />
              <Text className="pt-1 text-xs text-muted">
                {when(c.updatedAt, t)}
              </Text>
            </View>
            <Text
              numberOfLines={3}
              className="font-medium text-[15px] leading-5 text-fg"
            >
              {c.title}
            </Text>
          </Pressable>
        );
      })}
    </TileSlider>
  );
}

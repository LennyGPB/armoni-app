import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { rpcOk } from "@/lib/rpc";
import {
  useProgram,
  useSportMutation,
  weekdayName,
  type ProgramPage,
} from "@/modules/sport/model";
import { usePlanStarter } from "@/modules/sport/plan-starter";
import { ChangeSheet, PreferencesSheet } from "@/modules/sport/program-editor";
import { SessionSlider } from "@/modules/sport/session-slider";
import { useTheme } from "@/theme/theme";
import { Hero } from "@/ui/hero";
import { ArrowRightIcon, DumbbellIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";

/** Programme : la semaine et ses séances, puis deux réglages (chacun dans sa feuille). */
export default function ProgramScreen() {
  const t = useSportT();
  const own = useSportSessionT();
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useProgram();
  const starter = usePlanStarter();
  const [sheet, setSheet] = useState<"change" | "prefs" | null>(null);
  // Ici et pas dans la feuille : elle se ferme, l'attente (~40 s) se voit sur la page.
  const generate = useSportMutation((instruction: string | null) =>
    rpcOk("sport", "generatePlanAction", instruction),
  );
  const plan = data?.plan;
  const close = () => setSheet(null);

  return (
    <Page
      title={t.program.title}
      backLabel={t.program.back}
      refreshing={isRefetching && !generate.isPending}
      onRefresh={() => void refetch()}
      footer={data && !plan && !generate.isPending ? starter.footer : null}
    >
      {isPending ? (
        <>
          <SkeletonCard lines={1} />
          <SkeletonCard lines={6} />
        </>
      ) : isError || !data ? (
        <Text className="text-base text-muted">{t.program.failed}</Text>
      ) : generate.isPending ? (
        <Hero tone="sport" icon={DumbbellIcon} title={t.program.working} />
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          {generate.isError ? (
            <Text
              accessibilityRole="alert"
              className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {t.program.failed}
            </Text>
          ) : null}
          {plan ? <SessionSlider sessions={plan.sessions} /> : starter.body}
          {plan?.note ? (
            <Text className="px-1 text-sm leading-6 text-soft">
              {plan.note}
            </Text>
          ) : null}
          <ThreadList
            color={colors.sport}
            items={[
              ...(plan
                ? [
                    {
                      key: "change",
                      accessibilityLabel: own.change,
                      onPress: () => setSheet("change"),
                      content: <Row title={own.change} hint={own.changeHint} />,
                      aside: <ArrowRightIcon size={16} color={colors.muted} />,
                    },
                  ]
                : []),
              {
                key: "prefs",
                accessibilityLabel: own.prefs,
                onPress: () => setSheet("prefs"),
                content: (
                  <Row
                    title={own.prefs}
                    hint={summary(data.settings) || t.program.prefsHint}
                  />
                ),
                aside: <ArrowRightIcon size={16} color={colors.muted} />,
              },
            ]}
          />
        </Animated.View>
      )}

      {sheet === "change" ? (
        <ChangeSheet
          onClose={close}
          onRun={(instruction) => {
            close();
            generate.mutate(instruction);
          }}
        />
      ) : null}
      {sheet === "prefs" && data ? (
        <PreferencesSheet settings={data.settings} onClose={close} />
      ) : null}
    </Page>
  );
}

/** « Lun. Mer. Ven. · 45 min · dos » */
const summary = (settings: ProgramPage["settings"]) =>
  [
    settings.preferredDays.map((d) => weekdayName(d, "short")).join(" "),
    settings.maxMinutes ? `${settings.maxMinutes} min` : "",
    settings.careAreas ?? "",
  ]
    .filter(Boolean)
    .join(" · ");

function Row({ title, hint }: { title: string; hint: string }) {
  return (
    <View className="gap-0.5">
      <Text className="font-medium text-base text-fg">{title}</Text>
      <Text className="text-sm text-muted" numberOfLines={1}>
        {hint}
      </Text>
    </View>
  );
}

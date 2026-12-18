import { Hero } from "@/ui/hero";
import { LiquidButton } from "@/ui/liquid-button";
import { PlaneIcon } from "@/ui/icons";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useTravelT } from "@/i18n/travel-messages";
import { rpc } from "@/lib/rpc";
import { money } from "@/modules/cards";
import {
  cleanAmount,
  fmt,
  useTravelCurrency,
  useTravelMutation,
  type DestinationIdea,
} from "@/modules/travel/model";
import { LinkedBlocks } from "@/modules/routines/liquid-parts";
import { Failed } from "@/modules/travel/parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { Page } from "@/ui/page";

const DAYS = ["3", "5", "7", "10", "14"];

/** Assistant « trouver une destination » : quelques questions, puis 3 propositions. */
export default function NewTripScreen() {
  const t = useTravelT().assistant;
  const { colors } = useTheme();
  const currency = useTravelCurrency().data?.currency ?? "EUR";
  const [form, setForm] = useState({
    days: "5",
    month: "",
    budget: "",
    wishes: "",
    from: "",
  });
  const [ideas, setIdeas] = useState<DestinationIdea[] | null>(null);
  const search = useTravelMutation(() =>
    rpc<DestinationIdea[]>("travel", "findDestinations", {
      days: Number(form.days),
      month: form.month.trim() || "—",
      budget: Number(form.budget) > 0 ? Number(form.budget) : null,
      wishes: form.wishes.trim(),
      from: form.from.trim() || null,
    }),
  );
  const choose = useTravelMutation((idea: DestinationIdea) =>
    rpc<{ ok: boolean; id?: string }>("travel", "chooseDestination", {
      ...idea,
      period: form.month.trim() || null,
    }),
  );
  const whole = (value: number) => money(Math.round(value * 100), currency);

  const run = () =>
    search.mutate(undefined, {
      onSuccess: (result) => setIdeas(result),
      onError: () => setIdeas([]),
    });

  return (
    <Page
      title={t.title}
      backLabel={t.back}
      footer={
        !search.isPending && !(ideas && ideas.length > 0) ? (
          <LiquidButton label={t.search} onPress={run} />
        ) : null
      }
    >
      {search.isPending ? (
        <Hero tone="trip" icon={PlaneIcon} title={t.searching} />
      ) : ideas && ideas.length > 0 ? (
        <View className="gap-4">
          <LinkedBlocks>
            {ideas.map((idea, index) => (
              <Animated.View
                key={idea.destination}
                entering={FadeInDown.delay(index * 100).duration(300)}
                className="gap-3 rounded-4xl border border-fg/12 p-5"
              >
                <View className="gap-0.5">
                  <Text className="font-display text-2xl tracking-tight text-fg">
                    {idea.destination}
                  </Text>
                  <Text className="text-sm text-muted">{idea.country}</Text>
                </View>
                <Text className="text-base leading-6 text-soft">
                  {idea.reason}
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {idea.highlights.map((h) => (
                    <View key={h} className="rounded-full bg-trip/12 px-3 py-1">
                      <Text className="text-sm" style={{ color: colors.trip }}>
                        {h}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text className="text-sm text-soft">
                  {fmt(t.bestPeriod, { period: idea.bestPeriod })}
                </Text>
                <Text className="text-sm font-medium text-fg">
                  {fmt(t.estimate, {
                    min: whole(idea.budgetMin),
                    max: whole(idea.budgetMax),
                  })}
                </Text>
                <Button
                  label={fmt(t.choose, { name: idea.destination })}
                  loading={
                    choose.isPending &&
                    choose.variables?.destination === idea.destination
                  }
                  disabled={choose.isPending}
                  onPress={() =>
                    choose.mutate(idea, {
                      onSuccess: (result) => {
                        if (result.ok && result.id)
                          router.replace(`/travel/${result.id}` as Href);
                      },
                    })
                  }
                />
              </Animated.View>
            ))}
          </LinkedBlocks>
          <Text className="text-xs text-muted">{t.estimateHint}</Text>
          <Button
            label={t.again}
            variant="ghost"
            onPress={() => setIdeas(null)}
          />
        </View>
      ) : (
        <View className="gap-7">
          <ChipGroup
            linked
            label={t.days}
            options={DAYS.map((value) => ({
              value,
              label: fmt(t.daysOption, { count: Number(value) }),
            }))}
            value={[form.days]}
            onChange={(next) =>
              next[0] && setForm((f) => ({ ...f, days: next[0] }))
            }
          />
          <Field label={t.month}>
            <BareInput
              accessibilityLabel={t.month}
              placeholder={t.monthPlaceholder}
              value={form.month}
              maxLength={40}
              onChangeText={(month) => setForm((f) => ({ ...f, month }))}
            />
          </Field>
          <Field label={t.wishes}>
            <BareInput
              accessibilityLabel={t.wishes}
              placeholder={t.wishesPlaceholder}
              value={form.wishes}
              maxLength={300}
              onChangeText={(wishes) => setForm((f) => ({ ...f, wishes }))}
            />
          </Field>
          <Field label={t.budget}>
            <BareInput
              accessibilityLabel={t.budget}
              placeholder="1200"
              keyboardType="decimal-pad"
              value={form.budget}
              onChangeText={(v) =>
                setForm((f) => ({ ...f, budget: cleanAmount(v) }))
              }
            />
          </Field>
          <Field label={t.from}>
            <BareInput
              accessibilityLabel={t.from}
              placeholder={t.fromPlaceholder}
              value={form.from}
              maxLength={80}
              onChangeText={(from) => setForm((f) => ({ ...f, from }))}
            />
          </Field>
          {ideas && ideas.length === 0 ? <Failed text={t.failed} /> : null}
        </View>
      )}
    </Page>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-1">
      <Text className="font-display text-lg tracking-tight text-fg">
        {label}
      </Text>
      {children}
    </View>
  );
}

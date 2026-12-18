import { Hero } from "@/ui/hero";
import { LiquidButton } from "@/ui/liquid-button";
import { PlaneIcon } from "@/ui/icons";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { useTravelT } from "@/i18n/travel-messages";
import { useTravelOwnT } from "@/i18n/travel-own-messages";
import { rpc } from "@/lib/rpc";
import { IdeaSlider } from "@/modules/travel/idea-slider";
import {
  cleanAmount,
  fmt,
  useTravelCurrency,
  useTravelMutation,
  type DestinationIdea,
} from "@/modules/travel/model";
import { Failed, Field } from "@/modules/travel/parts";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { Page } from "@/ui/page";

const DAYS = ["3", "5", "7", "10", "14"];

/** Assistant « trouver une destination » : quelques questions, puis 3 propositions, une par carte. */
export default function NewTripScreen() {
  const t = useTravelT().assistant;
  const own = useTravelOwnT();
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
  const [index, setIndex] = useState(0);
  const choose = useTravelMutation(async (idea: DestinationIdea) => {
    const result = await rpc<{ ok: boolean; id?: string }>(
      "travel",
      "chooseDestination",
      { ...idea, period: form.month.trim() || null },
    );
    if (!result.ok || !result.id) throw new Error("choose_destination");
    return result.id;
  });
  const found = !search.isPending && ideas && ideas.length > 0 ? ideas : null;
  const shown = found?.[index];

  const run = () =>
    search.mutate(undefined, {
      onSuccess: (result) => {
        setIndex(0);
        setIdeas(result);
      },
      onError: () => setIdeas([]),
    });

  return (
    <Page
      title={found ? fmt(own.ideas, { count: found.length }) : t.title}
      backLabel={t.back}
      footer={
        search.isPending ? null : shown ? (
          <LiquidButton
            label={fmt(t.choose, { name: shown.destination })}
            loading={choose.isPending}
            onPress={() =>
              choose.mutate(shown, {
                onSuccess: (id) => router.replace(`/travel/${id}` as Href),
              })
            }
          />
        ) : (
          <LiquidButton label={t.search} onPress={run} />
        )
      }
    >
      {search.isPending ? (
        <Hero tone="trip" icon={PlaneIcon} title={t.searching} />
      ) : found ? (
        <View className="gap-5">
          <IdeaSlider ideas={found} currency={currency} onIndex={setIndex} />
          {choose.isError ? <Failed text={own.error} /> : null}
          <View className="flex-row flex-wrap justify-center">
            <Button
              label={t.again}
              variant="ghost"
              onPress={() => setIdeas(null)}
            />
            <Button
              label={own.create}
              variant="ghost"
              onPress={() => router.push("/travel/edit" as Href)}
            />
          </View>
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

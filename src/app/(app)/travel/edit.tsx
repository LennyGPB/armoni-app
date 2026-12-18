import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { useTravelT } from "@/i18n/travel-messages";
import { useTravelOwnT } from "@/i18n/travel-own-messages";
import { rpc, rpcOk } from "@/lib/rpc";
import {
  cleanAmount,
  daysUntil,
  fmt,
  formatDay,
  useTravelMutation,
  useTrip,
  type TripView,
} from "@/modules/travel/model";
import { Failed, Field } from "@/modules/travel/parts";
import { BareInput, ChipGroup } from "@/ui/chips";
import { LiquidButton } from "@/ui/liquid-button";
import { Page } from "@/ui/page";
import { RangeCalendar } from "@/ui/range-calendar";
import { SkeletonCard } from "@/ui/skeleton";

/** Ajouter son propre voyage, ou en modifier un (`?id=`), proposé ou non. */
export default function EditTripScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return id ? <Loaded id={id} /> : <Editor />;
}

function Loaded({ id }: { id: string }) {
  const t = useTravelOwnT();
  const back = useTravelT().trip.back;
  const { data, isPending } = useTrip(id);
  if (data) return <Editor trip={data.trip} />;
  return (
    <Page title={t.edit} backLabel={back}>
      {isPending ? <SkeletonCard lines={4} /> : <Failed text={t.error} />}
    </Page>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Jour du téléphone (AAAA-MM-JJ). */
function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function Editor({ trip }: { trip?: TripView }) {
  const t = useTravelOwnT();
  const back = useTravelT().trip.back;
  const [form, setForm] = useState({
    title: trip?.title ?? "",
    dated: !trip || Boolean(trip.startDate),
    start: trip?.startDate ?? null,
    end: trip?.endDate ?? null,
    period: trip?.period ?? "",
    budget: trip?.budgetMinor ? String(trip.budgetMinor / 100) : "",
    notes: trip?.notes ?? "",
  });
  const set = (patch: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...patch }));
  const [confirm, setConfirm] = useState(false);
  const save = useTravelMutation(async () => {
    const result = await rpc<{ ok: boolean; id?: string }>(
      "travel",
      "saveTripAction",
      {
        title: form.title.trim(),
        startDate: form.dated ? form.start : null,
        endDate: form.dated ? form.end : null,
        period: form.dated ? null : form.period.trim() || null,
        budget: Number(form.budget) > 0 ? Number(form.budget) : null,
        notes: form.notes.trim() || null,
      },
      trip?.id ?? null,
    );
    if (!result.ok || !result.id) throw new Error("save_trip");
    return result.id;
  });
  const remove = useTravelMutation(() =>
    rpcOk("travel", "deleteTrip", trip?.id),
  );
  const busy = save.isPending || remove.isPending;

  const picked = !form.start
    ? t.pickStart
    : !form.end
      ? fmt(t.pickEnd, { start: formatDay(form.start) })
      : `${formatDay(form.start)} → ${formatDay(form.end)} · ${fmt(t.days, {
          count: daysUntil(form.end, form.start) + 1,
        })}`;

  return (
    <Page
      title={trip ? t.edit : t.create}
      backLabel={back}
      footer={
        <LiquidButton
          label={t.save}
          loading={save.isPending}
          disabled={!form.title.trim() || busy}
          onPress={() =>
            save.mutate(undefined, {
              onSuccess: (id) =>
                trip ? router.back() : router.replace(`/travel/${id}` as Href),
            })
          }
        />
      }
    >
      <View className="gap-7">
        <Field label={t.where}>
          <BareInput
            accessibilityLabel={t.where}
            placeholder={t.wherePlaceholder}
            value={form.title}
            maxLength={80}
            onChangeText={(title) => set({ title })}
          />
        </Field>

        <View className="gap-4">
          <ChipGroup
            linked
            label={t.when}
            options={[
              { value: "dated", label: t.dated },
              { value: "undated", label: t.undated },
            ]}
            value={[form.dated ? "dated" : "undated"]}
            onChange={([next]) => next && set({ dated: next === "dated" })}
          />
          {form.dated ? (
            <View className="gap-3 rounded-4xl border border-fg/12 px-3 pb-2 pt-3">
              <RangeCalendar
                today={localToday()}
                value={{ start: form.start, end: form.end }}
                onChange={set}
                labels={{ previous: t.previousMonth, next: t.nextMonth }}
              />
              <Text
                accessibilityLiveRegion="polite"
                className="pb-2 text-center text-sm font-semibold text-accent"
              >
                {picked}
              </Text>
            </View>
          ) : (
            <BareInput
              accessibilityLabel={t.when}
              placeholder={t.undatedPlaceholder}
              value={form.period}
              maxLength={80}
              onChangeText={(period) => set({ period })}
            />
          )}
        </View>

        <Field label={t.budgetField}>
          <BareInput
            accessibilityLabel={t.budgetField}
            placeholder="1200"
            keyboardType="decimal-pad"
            value={form.budget}
            onChangeText={(v) => set({ budget: cleanAmount(v) })}
          />
        </Field>
        <Field label={t.notes}>
          <BareInput
            accessibilityLabel={t.notes}
            placeholder={t.notesPlaceholder}
            value={form.notes}
            maxLength={400}
            onChangeText={(notes) => set({ notes })}
          />
        </Field>

        {save.isError || remove.isError ? <Failed text={t.error} /> : null}

        {trip ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            hitSlop={8}
            onPress={() =>
              confirm
                ? remove.mutate(undefined, {
                    onSuccess: () => router.dismissTo("/travel" as Href),
                  })
                : setConfirm(true)
            }
            className="self-center px-4 py-2 active:opacity-60"
          >
            <Text
              className={`text-sm font-semibold ${confirm ? "text-danger" : "text-muted"}`}
            >
              {confirm ? t.deleteConfirm : t.delete}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Page>
  );
}

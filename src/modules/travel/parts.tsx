import { PlaneIcon } from "@/ui/icons";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { deviceLocale } from "@/i18n";
import { DUMP_MESSAGES } from "@/i18n/dump-messages";
import { useTravelT } from "@/i18n/travel-messages";
import { rpcOk } from "@/lib/rpc";
import { FieldBox, LiquidTube } from "@/modules/routines/liquid-parts";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { BubbleIcon } from "@/ui/bubble-icon";
import { GlassSheet } from "@/ui/glass-sheet";

import {
  BOOKING_KINDS,
  cleanAmount,
  isDay,
  useTravelMutation,
  type BookingKind,
  type TripView,
} from "./model";

export const bookingKindLabel = (kind: string) =>
  DUMP_MESSAGES[deviceLocale].bookingKinds[kind as BookingKind] ?? kind;

/** L'IA travaille (jusqu'à ~40 s) : l'entité s'anime. */
export function Working({ text }: { text: string }) {
  return (
    <View
      accessibilityRole="progressbar"
      className="flex-row items-center gap-5 rounded-4xl border border-fg/12 p-5"
    >
      <BubbleIcon tone="trip" icon={PlaneIcon} size={72} lively />
      <Text className="flex-1 font-display text-lg tracking-tight text-soft">
        {text}
      </Text>
    </View>
  );
}

export function Failed({ text }: { text: string }) {
  return (
    <Text
      accessibilityRole="alert"
      className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
    >
      {text}
    </Text>
  );
}

function Label({ children }: { children: string }) {
  return <Text className="text-sm font-semibold text-muted">{children}</Text>;
}

/** Dates (AAAA-MM-JJ) et budget, suppression du voyage. */
export function SettingsSheet({
  open,
  onClose,
  trip,
}: {
  open: boolean;
  onClose: () => void;
  trip: TripView;
}) {
  const t = useTravelT();
  const [form, setForm] = useState({
    start: trip.startDate ?? "",
    end: trip.endDate ?? "",
    budget: trip.budgetMinor ? String(trip.budgetMinor / 100) : "",
  });
  const save = useTravelMutation(() =>
    rpcOk("travel", "updateTrip", trip.id, {
      startDate: form.start || null,
      endDate: form.end || null,
      budget: Number(form.budget) > 0 ? Number(form.budget) : null,
    }),
  );
  const remove = useTravelMutation(() =>
    rpcOk("travel", "deleteTrip", trip.id),
  );
  const valid =
    (!form.start || isDay(form.start)) &&
    (!form.end || (isDay(form.end) && (!form.start || form.end >= form.start)));

  return (
    <GlassSheet open={open} onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 560 }}
      >
        <Text className="font-display text-2xl text-fg">{t.trip.settings}</Text>
        <View className="gap-5">
          <View className="gap-2">
            <Label>{t.trip.start}</Label>
            <FieldBox>
              <BareInput
                accessibilityLabel={t.trip.start}
                placeholder="2027-03-14"
                value={form.start}
                maxLength={10}
                keyboardType="numbers-and-punctuation"
                onChangeText={(start) => setForm((f) => ({ ...f, start }))}
              />
            </FieldBox>
          </View>
          <View className="gap-2">
            <Label>{t.trip.end}</Label>
            <FieldBox>
              <BareInput
                accessibilityLabel={t.trip.end}
                placeholder="2027-03-21"
                value={form.end}
                maxLength={10}
                keyboardType="numbers-and-punctuation"
                onChangeText={(end) => setForm((f) => ({ ...f, end }))}
              />
            </FieldBox>
          </View>
        </View>
        <View className="gap-2">
          <Label>{t.trip.budget}</Label>
          <FieldBox>
            <BareInput
              accessibilityLabel={t.trip.budget}
              placeholder="1200"
              value={form.budget}
              keyboardType="decimal-pad"
              onChangeText={(v) =>
                setForm((f) => ({ ...f, budget: cleanAmount(v) }))
              }
            />
          </FieldBox>
        </View>
        <Button
          label={t.trip.save}
          disabled={!valid}
          loading={save.isPending}
          onPress={() => save.mutate(undefined, { onSuccess: onClose })}
        />
        <Button
          label={t.trip.delete}
          variant="ghost"
          loading={remove.isPending}
          onPress={() =>
            remove.mutate(undefined, {
              onSuccess: () => {
                onClose();
                router.replace("/travel" as Href);
              },
            })
          }
        />
      </ScrollView>
    </GlassSheet>
  );
}

const EMPTY_BOOKING = {
  kind: "FLIGHT" as BookingKind,
  title: "",
  date: "",
  time: "",
  reference: "",
};

/** Ajouter une réservation. */
export function BookingSheet({
  open,
  onClose,
  tripId,
}: {
  open: boolean;
  onClose: () => void;
  tripId: string;
}) {
  const t = useTravelT();
  const [form, setForm] = useState(EMPTY_BOOKING);
  const add = useTravelMutation(() =>
    rpcOk("travel", "addBookingAction", tripId, {
      kind: form.kind,
      title: form.title.trim(),
      date: form.date || null,
      time: form.time || null,
      reference: form.reference.trim() || null,
    }),
  );
  const valid =
    form.title.trim().length > 0 &&
    (!form.date || isDay(form.date)) &&
    (!form.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(form.time));

  return (
    <GlassSheet open={open} onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 560 }}
      >
        <Text className="font-display text-2xl text-fg">{t.bookings.add}</Text>
        <BareInput
          accessibilityLabel={t.bookings.title}
          placeholder={t.bookings.titlePlaceholder}
          value={form.title}
          maxLength={120}
          onChangeText={(title) => setForm((f) => ({ ...f, title }))}
        />
        <ChipGroup
          linked
          options={BOOKING_KINDS.map((value) => ({
            value,
            label: bookingKindLabel(value),
          }))}
          value={[form.kind]}
          onChange={(next) =>
            next[0] && setForm((f) => ({ ...f, kind: next[0] as BookingKind }))
          }
        />
        <View className="flex-row gap-3">
          <View className="flex-[3] gap-2">
            <Label>{t.bookings.date}</Label>
            <FieldBox>
              <BareInput
                accessibilityLabel={t.bookings.date}
                placeholder="2027-03-14"
                value={form.date}
                maxLength={10}
                keyboardType="numbers-and-punctuation"
                onChangeText={(date) => setForm((f) => ({ ...f, date }))}
              />
            </FieldBox>
          </View>
          <View className="flex-[2] gap-2">
            <Label>{t.bookings.time}</Label>
            <FieldBox>
              <BareInput
                accessibilityLabel={t.bookings.time}
                placeholder="09:30"
                value={form.time}
                maxLength={5}
                keyboardType="numbers-and-punctuation"
                onChangeText={(time) => setForm((f) => ({ ...f, time }))}
              />
            </FieldBox>
          </View>
        </View>
        <BareInput
          accessibilityLabel={t.bookings.reference}
          placeholder={t.bookings.reference}
          value={form.reference}
          maxLength={60}
          onChangeText={(reference) => setForm((f) => ({ ...f, reference }))}
        />
        <Button
          label={t.bookings.save}
          disabled={!valid}
          loading={add.isPending}
          onPress={() =>
            add.mutate(undefined, {
              onSuccess: () => {
                setForm(EMPTY_BOOKING);
                onClose();
              },
            })
          }
        />
      </ScrollView>
    </GlassSheet>
  );
}

/** Jauge simple (0 à 1) avec son pourcentage. */
export function Gauge({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color: string;
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View className="gap-2.5">
      <LiquidTube percent={percent} color={color} label={label} />
      <Text className="text-sm text-muted">
        {label} · {percent} %
      </Text>
    </View>
  );
}

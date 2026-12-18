import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { HOME_KEY } from "@/home/model";
import { useTravelT } from "@/i18n/travel-messages";
import { useTravelOwnT } from "@/i18n/travel-own-messages";
import { rpc, rpcOk } from "@/lib/rpc";
import { money } from "@/modules/cards";
import {
  Eyebrow,
  LinkedBlocks,
  LiquidTube,
  TonePill,
} from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { CheckChain } from "@/ui/check-chain";
import { LiquidButton } from "@/ui/liquid-button";
import { ThreadList } from "@/ui/thread-list";
import { BareInput, ChipGroup } from "@/ui/chips";
import {
  BoltIcon,
  BookIcon,
  CheckIcon,
  CloseIcon,
  ListIcon,
  PlaneIcon,
  PlusIcon,
  SunIcon,
  WalletIcon,
} from "@/ui/icons";
import { ToneBlock } from "@/ui/tone-block";

import {
  dayDate,
  fmt,
  formatDay,
  PACKING_CATEGORIES,
  TRAVEL_KEY,
  useTravelMutation,
  type CheckItem,
  type TripPage,
} from "./model";
import {
  BookingSheet,
  bookingKindLabel,
  Failed,
  Gauge,
  Working,
} from "./parts";

type Props = { data: TripPage };

// ─── Itinéraire ──────────────────────────────────────────────

export function ItinerarySection({ data }: Props) {
  const messages = useTravelT();
  const t = messages.itinerary;
  const { colors } = useTheme();
  const { trip, todayIndex } = data;
  const [text, setText] = useState("");
  const generate = useTravelMutation((instruction: string | null) =>
    rpcOk("travel", "itineraryAction", trip.id, instruction),
  );

  return (
    <LinkedBlocks>
      {trip.phase === "ONGOING" ? <FreeTime tripId={trip.id} /> : null}
      {trip.itinerary.length > 0 ? (
        <ToneBlock
          tone="trip"
          icon={PlaneIcon}
          title={messages.trip.tabs.itinerary}
        >
          <ThreadList
            color={colors.trip}
            items={trip.itinerary.map((day) => {
              const today = day.day === todayIndex;
              return {
                key: String(day.day),
                mark: String(day.day),
                outline: !today,
                content: (
                  <View className="gap-3 pb-3">
                    <View className="flex-row items-baseline gap-2">
                      <Text
                        className="flex-1 font-display text-lg leading-6 tracking-tight"
                        style={{ color: today ? colors.trip : colors.fg }}
                        accessibilityLabel={`${fmt(t.day, { day: day.day })} · ${day.title}`}
                      >
                        {day.title}
                      </Text>
                      {trip.startDate ? (
                        <Text className="text-xs text-muted">
                          {formatDay(dayDate(trip.startDate, day.day))}
                        </Text>
                      ) : null}
                    </View>
                    {day.off ? (
                      <Text className="text-sm" style={{ color: colors.trip }}>
                        {t.off}
                      </Text>
                    ) : null}
                    {day.activities.map((a, i) => (
                      <View key={i} className="flex-row gap-3">
                        {a.time ? (
                          <Text className="w-12 pt-0.5 font-display text-sm text-muted">
                            {a.time}
                          </Text>
                        ) : null}
                        <View className="flex-1">
                          <Text className="text-base font-medium text-fg">
                            {a.title}
                          </Text>
                          {a.description ? (
                            <Text className="text-sm text-muted">
                              {a.description}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    ))}
                  </View>
                ),
              };
            })}
          />
        </ToneBlock>
      ) : generate.isPending ? null : (
        <View className="gap-4 rounded-4xl border border-fg/12 p-5">
          <Text className="text-sm text-muted">{t.empty}</Text>
          {generate.isError ? <Failed text={t.failed} /> : null}
          <LiquidButton
            label={t.create}
            onPress={() => generate.mutate(null)}
          />
        </View>
      )}

      {generate.isPending ? (
        <Working text={t.working} />
      ) : (
        trip.itinerary.length > 0 && (
          <ToneBlock tone="trip" icon={BoltIcon} title={t.change}>
            <View className="gap-3">
              <BareInput
                accessibilityLabel={t.change}
                placeholder={t.changeHint}
                value={text}
                maxLength={300}
                multiline
                onChangeText={setText}
              />
              {generate.isError ? <Failed text={t.failed} /> : null}
              <Button
                label={t.apply}
                disabled={!text.trim()}
                onPress={() =>
                  generate.mutate(text.trim(), { onSuccess: () => setText("") })
                }
              />
            </View>
          </ToneBlock>
        )
      )}
    </LinkedBlocks>
  );
}

/** « J'ai X h devant moi, je fais quoi ? » (pendant le voyage). */
function FreeTime({ tripId }: { tripId: string }) {
  const t = useTravelT().itinerary;
  const [hours, setHours] = useState("2");
  const ask = useMutation({
    mutationFn: (h: number) =>
      rpc<string | null>("travel", "freeTimeAction", tripId, h),
  });
  return (
    <ToneBlock tone="trip" icon={SunIcon} title={t.free}>
      <ChipGroup
        linked
        options={["1", "2", "3", "4"].map((value) => ({
          value,
          label: fmt(t.hours, { count: Number(value) }),
        }))}
        value={[hours]}
        onChange={(next) => next[0] && setHours(next[0])}
      />
      {ask.isPending ? (
        <Working text={t.freeLoading} />
      ) : ask.data ? (
        <Text className="font-display text-lg leading-7 text-fg">
          {ask.data}
        </Text>
      ) : ask.isSuccess || ask.isError ? (
        <Text className="text-sm text-muted">{t.freeFailed}</Text>
      ) : null}
      {!ask.isPending ? (
        <Button
          label={t.free}
          variant="secondary"
          onPress={() => ask.mutate(Number(hours))}
        />
      ) : null}
    </ToneBlock>
  );
}

// ─── Préparation ─────────────────────────────────────────────

export function PrepSection({ data }: Props) {
  const t = useTravelT().prep;
  const { colors } = useTheme();
  const { trip, book } = data;
  const generate = useTravelMutation(() =>
    rpcOk("travel", "preparationAction", trip.id),
  );
  return (
    <View className="gap-4">
      <LinkedBlocks>
        <ToneBlock tone="trip" icon={CheckIcon} title={t.gauge}>
          <View className="pt-2">
            <Gauge
              value={trip.preparation}
              label={t.gauge}
              color={colors.trip}
            />
          </View>
        </ToneBlock>
        {trip.papers.length > 0 ? (
          <ToneBlock tone="trip" icon={ListIcon} title={t.papers}>
            <Text className="rounded-2xl bg-trip/10 px-4 py-3 text-sm text-soft">
              {t.papersHint}
            </Text>
            <CheckList tripId={trip.id} list="papers" items={trip.papers} />
          </ToneBlock>
        ) : null}
        {trip.packing.length > 0 ? (
          <ToneBlock tone="trip" icon={PlaneIcon} title={t.packing}>
            {PACKING_CATEGORIES.map((category) => {
              const lines = trip.packing.filter((i) => i.category === category);
              return lines.length > 0 ? (
                <View key={category} className="gap-0.5 pt-1">
                  <Eyebrow>{t.categories[category]}</Eyebrow>
                  <CheckList tripId={trip.id} list="packing" items={lines} />
                </View>
              ) : null;
            })}
          </ToneBlock>
        ) : null}
        {book ? (
          <ToneBlock tone="read" icon={BookIcon} title={t.book}>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push(`/reading/${book.id}` as Href)}
            >
              <Text className="font-display text-lg text-fg">{book.title}</Text>
              {book.author ? (
                <Text className="text-sm text-muted">{book.author}</Text>
              ) : null}
            </Pressable>
          </ToneBlock>
        ) : null}
      </LinkedBlocks>
      {trip.packing.length === 0 ? (
        generate.isPending ? (
          <Working text={t.working} />
        ) : (
          <>
            {generate.isError ? <Failed text={t.failed} /> : null}
            <LiquidButton
              label={t.generate}
              onPress={() => generate.mutate(undefined)}
            />
          </>
        )
      ) : null}
    </View>
  );
}

/** Coche optimiste d'un élément (bagages ou papiers). */
function CheckList({
  tripId,
  list,
  items,
}: {
  tripId: string;
  list: "packing" | "papers";
  items: CheckItem[];
}) {
  const { colors } = useTheme();
  const client = useQueryClient();
  const key = [...TRAVEL_KEY, tripId];
  const toggle = useMutation({
    mutationFn: (itemId: string) =>
      rpcOk("travel", "toggleCheck", tripId, list, itemId),
    onMutate: async (itemId) => {
      await client.cancelQueries({ queryKey: key, exact: true });
      const previous = client.getQueryData<TripPage>(key);
      if (previous)
        client.setQueryData<TripPage>(key, {
          ...previous,
          trip: {
            ...previous.trip,
            [list]: previous.trip[list].map((i) =>
              i.id === itemId ? { ...i, checked: !i.checked } : i,
            ),
          },
        });
      return { previous };
    },
    onError: (_e, _v, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: TRAVEL_KEY });
      void client.invalidateQueries({ queryKey: HOME_KEY });
      void client.invalidateQueries({ queryKey: ["cards"] });
    },
  });
  return (
    <CheckChain
      color={colors.trip}
      rows={items.map((item) => ({
        key: item.id,
        title: item.label,
        done: item.checked,
        label: item.label,
        onToggle: () => toggle.mutate(item.id),
      }))}
    />
  );
}

// ─── Réservations ────────────────────────────────────────────

export function BookingsSection({ data }: Props) {
  const t = useTravelT();
  const { colors } = useTheme();
  const { trip } = data;
  const [adding, setAdding] = useState(false);
  const remove = useTravelMutation((bookingId: string) =>
    rpcOk("travel", "deleteBooking", trip.id, bookingId),
  );
  return (
    <View className="gap-4">
      <ToneBlock
        tone="trip"
        icon={PlaneIcon}
        title={t.trip.tabs.bookings}
        aside={
          trip.bookings.length > 0 ? (
            <TonePill
              label={String(trip.bookings.length)}
              color={colors.trip}
            />
          ) : null
        }
      >
        {trip.bookings.length === 0 ? (
          <Text className="text-sm text-muted">{t.bookings.empty}</Text>
        ) : (
          trip.bookings.map((b, i) => (
            <View
              key={b.id}
              className={`flex-row items-center gap-4 py-2 ${i > 0 ? "border-t border-fg/8" : ""}`}
            >
              <View className="flex-1">
                <Text
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: colors.trip }}
                >
                  {bookingKindLabel(b.kind)}
                </Text>
                <Text
                  className="font-medium text-base text-fg"
                  numberOfLines={1}
                >
                  {b.title}
                </Text>
                {b.date || b.time || b.reference ? (
                  <Text className="text-xs text-muted">
                    {[b.date ? formatDay(b.date) : null, b.time, b.reference]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={fmt(t.bookings.delete, { title: b.title })}
                hitSlop={8}
                disabled={remove.isPending}
                onPress={() => remove.mutate(b.id)}
                className="size-9 items-center justify-center rounded-full bg-fg/6"
              >
                <CloseIcon size={16} color={colors.muted} />
              </Pressable>
            </View>
          ))
        )}
      </ToneBlock>
      <Button
        label={t.bookings.add}
        variant="secondary"
        icon={<PlusIcon size={18} color={colors.fg} />}
        onPress={() => setAdding(true)}
      />
      {adding ? (
        <BookingSheet open onClose={() => setAdding(false)} tripId={trip.id} />
      ) : null}
    </View>
  );
}

// ─── Budget ──────────────────────────────────────────────────

export function BudgetSection({ data }: Props) {
  const t = useTravelT().budget;
  const own = useTravelOwnT();
  const { colors } = useTheme();
  const { trip, currency } = data;
  const cash = (minor: number) => money(minor, currency);
  const link = useTravelMutation(() => rpcOk("travel", "linkSavings", trip.id));
  const over = trip.budgetMinor !== null && trip.spentMinor > trip.budgetMinor;
  return (
    <View className="gap-4">
      <LinkedBlocks>
        {trip.estimateMinor ? (
          <ToneBlock tone="trip" icon={SunIcon} title={t.estimate}>
            <Text className="font-display text-3xl text-fg">
              {cash(trip.estimateMinor)}
            </Text>
            <Text className="text-xs text-muted">{t.estimateHint}</Text>
          </ToneBlock>
        ) : null}
        <ToneBlock tone="trip" icon={WalletIcon} title={t.spent}>
          <Text className="font-display text-4xl text-fg">
            {cash(trip.spentMinor)}
          </Text>
          {trip.budgetMinor ? (
            <>
              <View className="py-2">
                <LiquidTube
                  percent={(trip.spentMinor / trip.budgetMinor) * 100}
                  color={over ? colors.danger : colors.trip}
                  label={t.envelope}
                />
              </View>
              <Text className={`text-sm ${over ? "text-danger" : "text-soft"}`}>
                {over
                  ? fmt(t.over, {
                      amount: cash(trip.spentMinor - trip.budgetMinor),
                    })
                  : fmt(t.left, {
                      amount: cash(trip.budgetMinor - trip.spentMinor),
                    })}
              </Text>
            </>
          ) : (
            <Text className="text-sm text-muted">{own.noBudget}</Text>
          )}
        </ToneBlock>
      </LinkedBlocks>
      {trip.savingsGoalId ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/budget" as Href)}
          className="py-2"
        >
          <Text className="text-sm font-medium text-accent">
            {t.linked} · {t.goal}
          </Text>
        </Pressable>
      ) : trip.budgetMinor || trip.estimateMinor ? (
        <Button
          label={t.link}
          variant="secondary"
          loading={link.isPending}
          onPress={() => link.mutate(undefined)}
        />
      ) : null}
    </View>
  );
}

// ─── Carnet ──────────────────────────────────────────────────

export function JournalSection({ data }: Props) {
  const t = useTravelT().journal;
  const { colors } = useTheme();
  const { trip } = data;
  const [moment, setMoment] = useState("");
  const [liked, setLiked] = useState(trip.liked ?? "");
  const add = useTravelMutation((text: string) =>
    rpcOk("travel", "addMoment", trip.id, text),
  );
  const write = useTravelMutation(() =>
    rpcOk("travel", "journalAction", trip.id),
  );
  const save = useTravelMutation(() =>
    rpcOk("travel", "updateTrip", trip.id, {
      startDate: trip.startDate,
      endDate: trip.endDate,
      budget: trip.budgetMinor ? trip.budgetMinor / 100 : null,
      liked: liked.trim() || null,
    }),
  );
  return (
    <View className="gap-4">
      <LinkedBlocks>
        {trip.journal ? (
          <ToneBlock tone="trip" icon={BookIcon} title={t.title}>
            <Text className="text-base leading-6 text-soft">
              {trip.journal}
            </Text>
          </ToneBlock>
        ) : null}
        <ToneBlock
          tone="trip"
          icon={SunIcon}
          title={t.moments}
          aside={
            trip.moments.length > 0 ? (
              <TonePill
                label={String(trip.moments.length)}
                color={colors.trip}
              />
            ) : null
          }
        >
          {trip.moments.length === 0 ? (
            <Text className="text-sm text-muted">{t.noMoments}</Text>
          ) : (
            <ThreadList
              color={colors.trip}
              items={trip.moments.map((m) => ({
                key: m.id,
                content: (
                  <View className="gap-0.5">
                    <Text className="text-base text-fg">{m.text}</Text>
                    <Text className="text-xs text-muted">
                      {formatDay(m.date)}
                    </Text>
                  </View>
                ),
              }))}
            />
          )}
          <View className="flex-row items-end gap-3">
            <View className="flex-1">
              <BareInput
                accessibilityLabel={t.add}
                placeholder={t.placeholder}
                value={moment}
                maxLength={500}
                onChangeText={setMoment}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.add}
              disabled={!moment.trim() || add.isPending}
              onPress={() =>
                add.mutate(moment.trim(), { onSuccess: () => setMoment("") })
              }
              className={`size-11 items-center justify-center rounded-full bg-accent ${
                moment.trim() ? "" : "opacity-40"
              }`}
            >
              <PlusIcon size={20} color={colors.onAccent} />
            </Pressable>
          </View>
        </ToneBlock>
      </LinkedBlocks>

      {write.isPending ? (
        <Working text={t.working} />
      ) : (
        <>
          {write.isError ? <Failed text={t.failed} /> : null}
          {trip.moments.length > 0 ? (
            <Button
              label={t.generate}
              variant="secondary"
              onPress={() => write.mutate(undefined)}
            />
          ) : null}
        </>
      )}

      {trip.phase === "DONE" ? (
        <View className="gap-2">
          <Text className="text-sm font-semibold text-muted">{t.liked}</Text>
          <BareInput
            accessibilityLabel={t.liked}
            placeholder={t.likedPlaceholder}
            value={liked}
            maxLength={500}
            multiline
            onChangeText={setLiked}
          />
          <Button
            label={t.save}
            variant="secondary"
            loading={save.isPending}
            disabled={liked.trim() === (trip.liked ?? "")}
            onPress={() => save.mutate(undefined)}
          />
        </View>
      ) : null}
    </View>
  );
}

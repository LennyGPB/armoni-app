import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { Button } from "@/ui/button";
import { BareInput, ChipGroup } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";

import {
  dayName,
  MEAL_STATUSES,
  useFoodAction,
  WEEKDAYS,
  type FoodSettings,
  type Meal,
  type MealStatus,
  type Slots,
} from "./model";

function Label({ children }: { children: string }) {
  return <Text className="text-sm font-semibold text-muted">{children}</Text>;
}

/** Une envie facultative, puis « Autre idée » (l'IA remplace le repas). */
export function WishSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (wish: string | null) => void;
}) {
  const t = useFoodT().tonight;
  const [wish, setWish] = useState("");
  return (
    <GlassSheet open={open} onClose={onClose}>
      <View className="gap-5">
        <Text className="font-display text-2xl text-fg">{t.wish}</Text>
        <BareInput
          accessibilityLabel={t.wish}
          placeholder={t.wishPlaceholder}
          value={wish}
          onChangeText={setWish}
          maxLength={200}
          autoFocus
        />
        <Button
          label={t.other}
          onPress={() => {
            onSubmit(wish.trim() || null);
            setWish("");
            onClose();
          }}
        />
      </View>
    </GlassSheet>
  );
}

/** Modifier la semaine en une phrase, ou tout refaire. La page montre l'attente. */
export function ChangeSheet({
  onClose,
  onRun,
}: {
  onClose: () => void;
  /** null : tout refaire. */
  onRun: (instruction: string | null) => void;
}) {
  const t = useFoodT().change;
  const own = useFoodOwnT();
  const [text, setText] = useState("");
  return (
    <GlassSheet open onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-display text-2xl text-fg">{own.change}</Text>
        <BareInput
          accessibilityLabel={own.change}
          placeholder={t.placeholder}
          value={text}
          onChangeText={setText}
          maxLength={300}
        />
        <ChipGroup
          options={own.changeIdeas.map((idea) => ({
            value: idea,
            label: idea,
          }))}
          value={own.changeIdeas.filter((idea) => idea === text)}
          onChange={([idea]) => setText(idea ?? "")}
        />
      </ScrollView>
      <View className="gap-1">
        <Button
          label={t.apply}
          disabled={!text.trim()}
          onPress={() => onRun(text.trim())}
        />
        <Button label={own.redo} variant="ghost" onPress={() => onRun(null)} />
      </View>
    </GlassSheet>
  );
}

/** Le jour d'un repas et ce qu'il est devenu : enregistré dès qu'on touche. */
export function PlaceSheet({
  meal,
  onClose,
}: {
  meal: Meal;
  onClose: () => void;
}) {
  const t = useFoodT();
  const own = useFoodOwnT();
  const move = useFoodAction("moveMealAction", (day: number) => [meal.id, day]);
  const status = useFoodAction("setMealStatus", (next: MealStatus) => [
    meal.id,
    next,
  ]);
  return (
    <GlassSheet open onClose={onClose}>
      <View className="gap-6 pb-2">
        <Text className="font-display text-2xl text-fg">{own.placeRow}</Text>
        <ChipGroup
          linked
          options={WEEKDAYS.map((d) => ({
            value: String(d),
            label: dayName(d),
          }))}
          value={[String(move.isPending ? move.variables : meal.day)]}
          onChange={([next]) => {
            const day = Number(next);
            if (day && day !== meal.day) move.mutate(day);
          }}
        />
        <ChipGroup
          linked
          options={MEAL_STATUSES.map((s) => ({
            value: s,
            label: t.week.status[s],
          }))}
          value={[status.isPending ? status.variables : meal.status]}
          onChange={([next]) => {
            if (next && next !== meal.status) status.mutate(next as MealStatus);
          }}
        />
        {move.isError || status.isError ? (
          <Text
            accessibilityRole="alert"
            className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {own.error}
          </Text>
        ) : null}
      </View>
    </GlassSheet>
  );
}

/** Préférences : personnes, repas à planifier, goûts, budget courses. */
export function PrefsSheet({
  open,
  onClose,
  settings,
}: {
  open: boolean;
  onClose: () => void;
  settings: FoodSettings;
}) {
  const t = useFoodT().prefs;
  const [form, setForm] = useState({
    people: settings.people,
    slots: settings.slots,
    likes: settings.likes ?? "",
    dislikes: settings.dislikes ?? "",
    budget: settings.groceryBudget ? String(settings.groceryBudget) : "",
  });
  const save = useFoodAction("updateFoodSettings", (f: typeof form) => [
    {
      people: f.people,
      slots: f.slots,
      likes: f.likes.trim() || null,
      dislikes: f.dislikes.trim() || null,
      groceryBudget: Number(f.budget) > 0 ? Number(f.budget) : null,
    },
  ]);
  const set = (patch: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...patch }));

  return (
    <GlassSheet open={open} onClose={onClose}>
      <ScrollView
        contentContainerClassName="gap-5 pb-2"
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: 560 }}
      >
        <View className="gap-1.5">
          <Text className="font-display text-2xl text-fg">{t.title}</Text>
          <Text className="text-sm text-muted">{t.hint}</Text>
        </View>
        <View className="gap-2">
          <Label>{t.people}</Label>
          <ChipGroup
            linked
            options={[1, 2, 3, 4, 5, 6].map((n) => ({
              value: String(n),
              label: String(n),
            }))}
            value={[String(form.people)]}
            onChange={(v) => v[0] && set({ people: Number(v[0]) })}
          />
        </View>
        <View className="gap-2">
          <Label>{t.slots}</Label>
          <ChipGroup
            linked
            options={(["DINNER", "LUNCH", "BOTH"] as const).map((value) => ({
              value,
              label: t.slotOptions[value],
            }))}
            value={[form.slots]}
            onChange={(v) => v[0] && set({ slots: v[0] as Slots })}
          />
        </View>
        <View className="gap-2">
          <Label>{t.likes}</Label>
          <BareInput
            accessibilityLabel={t.likes}
            placeholder={t.likesPlaceholder}
            value={form.likes}
            maxLength={300}
            onChangeText={(likes) => set({ likes })}
          />
        </View>
        <View className="gap-2">
          <Label>{t.dislikes}</Label>
          <BareInput
            accessibilityLabel={t.dislikes}
            placeholder={t.dislikesPlaceholder}
            value={form.dislikes}
            maxLength={300}
            onChangeText={(dislikes) => set({ dislikes })}
          />
        </View>
        <View className="gap-2">
          <Label>{t.budget}</Label>
          <BareInput
            accessibilityLabel={t.budget}
            keyboardType="decimal-pad"
            value={form.budget}
            onChangeText={(text) =>
              set({ budget: text.replace(/[^\d.,]/g, "").replace(",", ".") })
            }
          />
        </View>
      </ScrollView>
      <Button
        label={t.save}
        loading={save.isPending}
        onPress={() => save.mutate(form, { onSuccess: onClose })}
      />
    </GlassSheet>
  );
}

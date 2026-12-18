import { Hero } from "@/ui/hero";
import { CheckChain } from "@/ui/check-chain";
import { LiquidButton } from "@/ui/liquid-button";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import {
  AISLES,
  fmt,
  quantityLabel,
  useFoodAction,
  useShopping,
  useToggleShopping,
} from "@/modules/food/model";
import { LinkedBlocks } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import { CheckIcon, ListIcon, PlusIcon } from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Liste de courses par rayon : cocher pendant les courses, ajouter un article. */
export default function ShoppingScreen() {
  const t = useFoodT().shopping;
  const common = useT().common;
  const { colors } = useTheme();
  const { data, isPending, isError, refetch, isRefetching } = useShopping();
  const toggle = useToggleShopping();
  const add = useFoodAction("addShoppingItemAction", (name: string) => [
    { name },
  ]);
  const clear = useFoodAction("clearBought", (_: void) => []);
  const [name, setName] = useState("");

  const items = data ?? [];
  const toBuy = items.filter((i) => !i.have);
  const owned = items.filter((i) => i.have);
  const submit = () => {
    const value = name.trim();
    if (!value) return;
    setName("");
    add.mutate(value);
  };

  return (
    <Page
      title={t.title}
      backLabel={t.back}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
      footer={
        toBuy.some((i) => i.checked) ? (
          <LiquidButton
            label={t.clear}
            loading={clear.isPending}
            onPress={() => clear.mutate()}
          />
        ) : null
      }
    >
      <View className="flex-row items-end gap-3">
        <View className="flex-1">
          <BareInput
            accessibilityLabel={t.add}
            placeholder={t.addPlaceholder}
            value={name}
            maxLength={120}
            returnKeyType="done"
            onChangeText={setName}
            onSubmitEditing={submit}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.add}
          disabled={!name.trim()}
          onPress={submit}
          className={`size-11 items-center justify-center rounded-full bg-accent ${name.trim() ? "" : "opacity-40"}`}
        >
          <PlusIcon size={20} color={colors.onAccent} />
        </Pressable>
      </View>

      {isPending ? (
        <>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </>
      ) : isError ? (
        <View className="gap-3">
          <Text className="text-base text-muted">{common.error}</Text>
          <Button
            label={common.retry}
            variant="secondary"
            onPress={() => void refetch()}
          />
        </View>
      ) : (
        <Animated.View entering={FadeInDown.duration(300)} className="gap-6">
          {toBuy.length === 0 ? (
            <Hero tone="food" icon={CheckIcon} title={t.empty} />
          ) : null}
          <LinkedBlocks>
            {AISLES.map((aisle) => {
              const lines = toBuy.filter((i) => i.aisle === aisle);
              if (lines.length === 0) return null;
              return (
                <ToneBlock
                  key={aisle}
                  tone="food"
                  icon={ListIcon}
                  title={t.aisles[aisle]}
                  aside={
                    <Text className="text-xs font-semibold text-food">
                      {lines.length}
                    </Text>
                  }
                >
                  <CheckChain
                    color={colors.food}
                    rows={lines.map((item) => ({
                      key: item.id,
                      done: item.checked,
                      label: fmt(t.check, { name: item.name }),
                      onToggle: () =>
                        toggle.mutate({ id: item.id, field: "checked" }),
                      content: (
                        <Text
                          className={`flex-1 text-base ${item.checked ? "text-muted line-through" : "text-fg"}`}
                          numberOfLines={1}
                        >
                          {item.name}
                          {quantityLabel(item) ? (
                            <Text className="text-xs text-muted">
                              {`  ${quantityLabel(item)}`}
                            </Text>
                          ) : null}
                        </Text>
                      ),
                      aside: (
                        <Pressable
                          accessibilityRole="button"
                          hitSlop={6}
                          onPress={() =>
                            toggle.mutate({ id: item.id, field: "have" })
                          }
                          className="rounded-full px-3 py-2 active:bg-fg/6"
                        >
                          <Text className="font-medium text-sm text-soft">
                            {t.have}
                          </Text>
                        </Pressable>
                      ),
                    }))}
                  />
                </ToneBlock>
              );
            })}
          </LinkedBlocks>

          {owned.length > 0 ? (
            <ToneBlock tone="food" icon={CheckIcon} title={t.owned}>
              <View className="flex-row flex-wrap gap-2">
                {owned.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.haveUndo} : ${item.name}`}
                    onPress={() =>
                      toggle.mutate({ id: item.id, field: "have" })
                    }
                    className="rounded-full bg-fg/6 px-3 py-1.5"
                  >
                    <Text className="text-sm text-soft">{item.name}</Text>
                  </Pressable>
                ))}
              </View>
            </ToneBlock>
          ) : null}
        </Animated.View>
      )}
    </Page>
  );
}

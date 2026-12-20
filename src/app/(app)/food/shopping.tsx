import { Hero } from "@/ui/hero";
import { CheckChain } from "@/ui/check-chain";
import { LiquidButton } from "@/ui/liquid-button";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/i18n";
import { useFoodT } from "@/i18n/food-messages";
import { useFoodOwnT } from "@/i18n/food-own-messages";
import { shareMessages } from "@/i18n/share-messages";
import { AISLE_ICONS } from "@/modules/food/aisle-icons";
import {
  AISLES,
  fmt,
  quantityLabel,
  useFoodAction,
  useShopping,
  useToggleShopping,
} from "@/modules/food/model";
import {
  LinkedBlocks,
  LiquidTube,
  TonePill,
} from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import {
  CheckIcon,
  CloseIcon,
  CoupleIcon,
  HomeIcon,
  PlusIcon,
} from "@/ui/icons";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ToneBlock } from "@/ui/tone-block";

/** Liste de courses par rayon : cocher pendant les courses, ajouter un article. */
export default function ShoppingScreen() {
  const t = useFoodT().shopping;
  const own = useFoodOwnT();
  const common = useT().common;
  const { colors } = useTheme();
  const { data, isPending, refetch } = useShopping();
  // Seul le geste montre la roue : à deux, la liste se relit toute seule.
  const [pulled, setPulled] = useState(false);
  const ts = shareMessages();
  const toggle = useToggleShopping();
  const add = useFoodAction("addShoppingItemAction", (name: string) => [
    { name },
  ]);
  const clear = useFoodAction("clearBought", (_: void) => []);
  const [name, setName] = useState("");

  const items = data?.items ?? [];
  const toBuy = items.filter((i) => !i.have);
  const owned = items.filter((i) => i.have);
  const bought = toBuy.filter((i) => i.checked).length;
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
      refreshing={pulled}
      onRefresh={() => {
        setPulled(true);
        void refetch().finally(() => setPulled(false));
      }}
      footer={
        bought > 0 ? (
          <LiquidButton
            label={t.clear}
            loading={clear.isPending}
            onPress={() => clear.mutate()}
          />
        ) : null
      }
    >
      {data?.shared ? (
        <View className="flex-row items-center gap-2">
          <CoupleIcon size={16} color={colors.couple} />
          <Text className="text-sm font-semibold text-couple">
            {data.shared.name
              ? fmt(ts.list, { name: data.shared.name })
              : ts.listSomeone}
          </Text>
        </View>
      ) : null}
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
      ) : !data ? (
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
            <Hero
              tone="food"
              icon={CheckIcon}
              title={t.empty}
              body={own.shoppingHint}
            />
          ) : (
            <View className="gap-3">
              <LiquidTube
                percent={(bought / toBuy.length) * 100}
                color={colors.food}
                label={t.title}
              />
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-sm font-semibold text-food">
                  {fmt(own.bought, { done: bought, total: toBuy.length })}
                </Text>
                <View className="flex-row items-center gap-1.5">
                  <HomeIcon size={15} color={colors.muted} />
                  <Text className="text-sm text-muted">{own.haveLegend}</Text>
                </View>
              </View>
            </View>
          )}
          <LinkedBlocks>
            {AISLES.map((aisle) => {
              const lines = toBuy.filter((i) => i.aisle === aisle);
              if (lines.length === 0) return null;
              return (
                <ToneBlock
                  key={aisle}
                  tone="food"
                  icon={AISLE_ICONS[aisle]}
                  title={t.aisles[aisle]}
                  aside={
                    <TonePill
                      label={`${lines.filter((i) => i.checked).length}/${lines.length}`}
                      color={colors.food}
                    />
                  }
                >
                  <CheckChain
                    color={colors.food}
                    rows={lines.map((item) => ({
                      key: item.id,
                      done: item.checked,
                      label: fmt(t.check, { name: item.name }),
                      onToggle: () =>
                        toggle.mutate({
                          id: item.id,
                          field: "checked",
                          value: !item.checked,
                        }),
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
                          accessibilityLabel={fmt(own.haveOne, {
                            name: item.name,
                          })}
                          hitSlop={6}
                          onPress={() =>
                            toggle.mutate({
                              id: item.id,
                              field: "have",
                              value: true,
                            })
                          }
                          className="size-10 items-center justify-center rounded-full bg-fg/6 active:opacity-60"
                        >
                          <HomeIcon size={17} color={colors.soft} />
                        </Pressable>
                      ),
                    }))}
                  />
                </ToneBlock>
              );
            })}
          </LinkedBlocks>

          {owned.length > 0 ? (
            <ToneBlock tone="food" icon={HomeIcon} title={t.owned}>
              <View className="flex-row flex-wrap gap-2">
                {owned.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.haveUndo} : ${item.name}`}
                    onPress={() =>
                      toggle.mutate({
                        id: item.id,
                        field: "have",
                        value: false,
                      })
                    }
                    className="flex-row items-center gap-2 rounded-full border border-fg/8 bg-surface py-2 pl-4 pr-3 active:opacity-60"
                  >
                    <Text className="text-sm text-soft">{item.name}</Text>
                    <CloseIcon size={12} color={colors.muted} />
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

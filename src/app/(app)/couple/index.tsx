import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { deviceLocale } from "@/i18n";
import { useCoupleT } from "@/i18n/couple-messages";
import { useAuth } from "@/lib/auth";
import { whenIn } from "@/modules/cards";
import { DateSheet, IdeasSheet, WishSheet } from "@/modules/couple/sheets";
import { ShareBlock } from "@/modules/couple/share";
import { TwoDrops } from "@/modules/couple/two-drops";
import {
  useCouple,
  useWishDone,
  WISH_KINDS,
  type CouplePage,
  type ImportantDate,
  type Wish,
  type WishKind,
} from "@/modules/couple/model";
import { fmt, formatDay } from "@/modules/life";
import { TonePill } from "@/modules/routines/liquid-parts";
import { useTheme } from "@/theme/theme";
import { AddRow } from "@/ui/add-row";
import { Button } from "@/ui/button";
import { CheckChain } from "@/ui/check-chain";
import { ChipGroup } from "@/ui/chips";
import { GAP } from "@/ui/gap";
import { Hero } from "@/ui/hero";
import {
  CalendarIcon,
  CoupleIcon,
  GiftIcon,
  HeartIcon,
  ListIcon,
  PlusIcon,
} from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { LoadError } from "@/ui/load-error";
import { Page } from "@/ui/page";
import { SkeletonCard } from "@/ui/skeleton";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

type Sheet =
  | { kind: "wish"; wish: Wish | null; of: WishKind }
  | { kind: "date"; date: ImportantDate | null }
  | { kind: "ideas" };

/** Couple : la prochaine date, ce qui est prévu, les envies notées au fil de l'eau. */
export default function CoupleScreen() {
  const t = useCoupleT();
  const { colors } = useTheme();
  const { data, isPending, refetch } = useCouple();
  const [pulled, setPulled] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [tab, setTab] = useState<WishKind>("outing");
  const close = () => setSheet(null);
  return (
    <Page
      title={data?.partner ? fmt(t.titleWith, { name: data.partner }) : t.title}
      backLabel={t.back}
      refreshing={pulled}
      onRefresh={() => {
        setPulled(true);
        void refetch().finally(() => setPulled(false));
      }}
      footer={
        data ? (
          <View className="gap-3">
            <Button
              variant="secondary"
              label={t.note}
              icon={<PlusIcon size={18} color={colors.fg} />}
              onPress={() => setSheet({ kind: "wish", wish: null, of: tab })}
            />
            <LiquidButton
              label={t.find}
              onPress={() => setSheet({ kind: "ideas" })}
            />
          </View>
        ) : null
      }
    >
      {isPending ? (
        <>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </>
      ) : data ? (
        <Content data={data} tab={tab} onTab={setTab} onSheet={setSheet} />
      ) : (
        <LoadError onRetry={() => void refetch()} />
      )}
      {data && sheet?.kind === "wish" ? (
        <WishSheet
          wish={sheet.wish}
          kind={sheet.of}
          today={data.today}
          onClose={close}
        />
      ) : null}
      {sheet?.kind === "date" ? (
        <DateSheet date={sheet.date} onClose={close} />
      ) : null}
      {sheet?.kind === "ideas" ? <IdeasSheet onClose={close} /> : null}
    </Page>
  );
}

function Content({
  data,
  tab,
  onTab,
  onSheet,
}: {
  data: CouplePage;
  tab: WishKind;
  onTab: (tab: WishKind) => void;
  onSheet: (sheet: Sheet) => void;
}) {
  const t = useCoupleT();
  const { colors } = useTheme();
  const tone = colors.couple;
  const { me } = useAuth();
  // La prochaine date est en grand ; la liste garde les suivantes.
  const next = data.dates[0];
  const gift = data.gifts[0];
  const wishes = tab === "outing" ? data.outings : data.gifts;
  const empty =
    !next &&
    data.planned.length + data.outings.length + data.gifts.length === 0;
  return (
    <Animated.View entering={FadeInDown.duration(300)} style={{ gap: GAP }}>
      {next ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={fmt(t.editDate, { title: next.title })}
          onPress={() => onSheet({ kind: "date", date: next })}
          className="gap-3 pb-3 active:opacity-80"
        >
          <TwoDrops
            inDays={next.inDays}
            names={[me?.name ?? null, data.partner]}
          />
          <View className="items-center gap-1">
            <Text className="font-semibold text-sm text-couple">
              {fmt(t.days, { count: next.inDays })}
            </Text>
            <Text className="text-center font-display text-[28px] leading-9 tracking-tight text-fg">
              {next.title}
            </Text>
            <Text className="text-center text-base text-soft">
              {[
                formatDay(next.next, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                }),
                next.years ? fmt(t.years, { count: next.years }) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            {gift && next.inDays <= 30 ? (
              <Text className="px-4 pt-1 text-center text-sm leading-5 text-soft">
                {fmt(t.giftHint, { gift: gift.text })}
              </Text>
            ) : null}
          </View>
        </Pressable>
      ) : empty ? (
        <Hero
          tone="couple"
          icon={CoupleIcon}
          title={t.emptyTitle}
          body={t.emptyBody}
        />
      ) : null}

      {data.planned.length > 0 ? (
        <ToneBlock tone="couple" icon={CalendarIcon} title={t.planned}>
          <Wishes
            list={data.planned}
            onEdit={(wish) => onSheet({ kind: "wish", wish, of: wish.kind })}
          />
        </ToneBlock>
      ) : null}

      <ToneBlock
        tone="couple"
        icon={tab === "gift" ? GiftIcon : HeartIcon}
        title={t.wishes}
      >
        <View className="gap-2 pb-1">
          <ChipGroup
            linked
            options={WISH_KINDS.map((value) => ({
              value,
              label: t.tabs[value],
            }))}
            value={[tab]}
            onChange={(picked) => {
              const kind = WISH_KINDS.find((k) => k === picked[0]);
              if (kind) onTab(kind);
            }}
          />
          {wishes.length > 0 ? (
            <Wishes
              key={tab}
              list={wishes}
              onEdit={(wish) => onSheet({ kind: "wish", wish, of: wish.kind })}
            />
          ) : (
            <Text className="pt-2 text-base leading-6 text-soft">
              {tab === "outing" ? t.noOuting : t.noGift}
            </Text>
          )}
        </View>
      </ToneBlock>

      <ToneBlock tone="couple" icon={CalendarIcon} title={t.dates}>
        {data.dates.length > 1 ? (
          <ThreadList
            color={tone}
            items={data.dates.slice(1).map((date) => ({
              key: date.id,
              accessibilityLabel: fmt(t.editDate, { title: date.title }),
              onPress: () => onSheet({ kind: "date", date }),
              content: (
                <View>
                  <Text
                    numberOfLines={1}
                    className="font-medium text-base leading-6 text-fg"
                  >
                    {date.title}
                  </Text>
                  <Text className="text-sm text-muted">
                    {formatDay(date.next)}
                  </Text>
                </View>
              ),
              aside: <TonePill color={tone} label={whenIn(date.inDays)} />,
            }))}
          />
        ) : null}
        <AddRow
          label={t.addDate}
          onPress={() => onSheet({ kind: "date", date: null })}
        />
      </ToneBlock>

      {data.shared !== undefined ? <ShareBlock data={data} /> : null}

      {data.done.length > 0 ? (
        <ToneBlock tone="couple" icon={ListIcon} title={t.memories}>
          <ThreadList
            color={tone}
            items={data.done.slice(0, 6).map((wish) => ({
              key: wish.id,
              content: (
                <Text numberOfLines={2} className="text-base leading-6 text-fg">
                  {wish.text}
                </Text>
              ),
              aside: wish.plannedOn ? (
                <Text className="text-sm text-muted">
                  {new Intl.DateTimeFormat(deviceLocale, {
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  }).format(new Date(`${wish.plannedOn}T12:00:00Z`))}
                </Text>
              ) : null,
            }))}
          />
        </ToneBlock>
      ) : null}
    </Animated.View>
  );
}

/** Des envies à cocher ; le jour prévu (ou « Prévoir ») ouvre la fiche. */
function Wishes({
  list,
  onEdit,
}: {
  list: Wish[];
  onEdit: (wish: Wish) => void;
}) {
  const t = useCoupleT();
  const { colors } = useTheme();
  const done = useWishDone();
  return (
    <View>
      <CheckChain
        rows={list.map((wish) => ({
          key: wish.id,
          done: wish.done,
          label: fmt(t.doneWish, { text: wish.text }),
          onToggle: () => done.mutate({ id: wish.id, done: !wish.done }),
          content: (
            <View className="flex-1">
              <Text
                numberOfLines={2}
                className={`font-medium text-base ${wish.done ? "text-muted line-through" : "text-fg"}`}
              >
                {wish.text}
              </Text>
              {wish.detail ? (
                <Text
                  numberOfLines={1}
                  dataDetectorType="link"
                  className="text-sm text-muted"
                >
                  {wish.detail}
                </Text>
              ) : null}
            </View>
          ),
          aside: (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={fmt(t.editWish, { text: wish.text })}
              hitSlop={10}
              onPress={() => onEdit(wish)}
              className="active:opacity-60"
            >
              <TonePill
                color={colors.couple}
                label={
                  wish.inDays !== null
                    ? whenIn(wish.inDays)
                    : wish.kind === "gift"
                      ? t.edit
                      : t.plan
                }
              />
            </Pressable>
          ),
        }))}
      />
      {done.isError ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t.error}
        </Text>
      ) : null}
    </View>
  );
}

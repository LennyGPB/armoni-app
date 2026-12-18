import { Fragment, useRef, useState, type ComponentRef } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { deviceLocale } from "@/i18n";
import { useTravelOwnT } from "@/i18n/travel-own-messages";
import { money } from "@/modules/cards";
import { useTheme } from "@/theme/theme";
import { mix } from "@/ui/bubble-icon";
import { PlaneIcon } from "@/ui/icons";
import { NECK, OutlineNeck } from "@/ui/neck";
import { ThreadList } from "@/ui/thread-list";
import { ToneBlock } from "@/ui/tone-block";

import { fmt, type DestinationIdea } from "./model";

/** Marge de l'écran (`Page`), et bout de la carte suivante qui dépasse. */
const MARGIN = 20;
const PEEK = 18;

const HEIGHT = 72;
const BASE = 48;
/** Hauteur d'un saut d'une ville à l'autre. */
const HOP = 26;
const PLANE = 44;
const STOP = 22;

/**
 * Les destinations proposées, une par carte. Au-dessus, la route : une escale par ville, et
 * l'avion saute de l'une à l'autre pendant qu'on glisse. Toucher une ville y va.
 */
export function IdeaSlider({
  ideas,
  currency,
  onIndex,
}: {
  ideas: DestinationIdea[];
  currency: string;
  onIndex: (index: number) => void;
}) {
  const { width: screen } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const single = ideas.length === 1;
  const width = screen - MARGIN * 2 - (single ? 0 : NECK + PEEK - MARGIN);
  const step = width + NECK;
  const last = ideas.length - 1;
  // La dernière carte s'arrête au bord droit : son saut est plus court d'un bout de carte.
  const lastHop = step - (NECK + PEEK - MARGIN);

  /** Position entre les villes (0 = la première). */
  const progress = useSharedValue(0);
  const shown = useSharedValue(0);
  const show = (next: number) => {
    setIndex(next);
    onIndex(next);
  };
  const onScroll = useAnimatedScrollHandler((e) => {
    const before = (last - 1) * step;
    const x = e.contentOffset.x;
    const at = Math.min(
      last,
      Math.max(0, x <= before ? x / step : last - 1 + (x - before) / lastHop),
    );
    progress.set(at);
    const near = Math.round(at);
    if (near !== shown.get()) {
      shown.set(near);
      scheduleOnRN(show, near);
    }
  });

  return (
    <View className="gap-5">
      {single ? null : (
        <Route
          names={ideas.map((idea) => idea.destination)}
          index={index}
          progress={progress}
          onPress={(i) =>
            scroll.current?.scrollTo({ x: i * step, animated: true })
          }
        />
      )}
      <Animated.ScrollView
        ref={scroll}
        horizontal
        scrollEnabled={!single}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={step}
        disableIntervalMomentum
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={{ marginHorizontal: -MARGIN }}
        contentContainerStyle={{ paddingHorizontal: MARGIN }}
      >
        {ideas.map((idea, i) => (
          <Fragment key={`${i}-${idea.destination}`}>
            {i > 0 ? <OutlineNeck side /> : null}
            <View style={{ width }}>
              <IdeaCard idea={idea} currency={currency} />
            </View>
          </Fragment>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function Route({
  names,
  index,
  progress,
  onPress,
}: {
  names: string[];
  index: number;
  progress: SharedValue<number>;
  onPress: (index: number) => void;
}) {
  const t = useTravelOwnT();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const gap = width / names.length;
  const x = (i: number) => (i + 0.5) * gap;

  const plane = useAnimatedStyle(() => {
    const at = progress.get();
    const part = at - Math.floor(at);
    const flight = part * (1 - part);
    return {
      position: "absolute",
      left: 0,
      top: BASE - PLANE / 2,
      width: PLANE,
      height: PLANE,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.trip,
      borderTopLeftRadius: PLANE * 0.54,
      borderTopRightRadius: PLANE * 0.44,
      borderBottomRightRadius: PLANE * 0.52,
      borderBottomLeftRadius: PLANE * 0.46,
      transform: [
        { translateX: (at + 0.5) * gap - PLANE / 2 },
        { translateY: -4 * HOP * flight },
        // S'étire en vol, reprend sa forme à l'arrivée.
        { scaleX: 1 + 0.5 * flight },
      ],
    };
  });

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ height: HEIGHT }}>
        {width > 0 ? (
          <>
            <Svg width={width} height={HEIGHT} style={{ position: "absolute" }}>
              {names.slice(1).map((name, i) => (
                <Path
                  key={`${i}-${name}`}
                  d={`M${x(i)} ${BASE}Q${x(i + 0.5)} ${BASE - HOP * 2} ${x(i + 1)} ${BASE}`}
                  fill="none"
                  stroke={mix(colors.bg, colors.trip, 0.45)}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              ))}
            </Svg>
            {names.map((name, i) => (
              <View
                key={`${i}-${name}`}
                style={{
                  position: "absolute",
                  left: x(i) - STOP / 2,
                  top: BASE - STOP / 2,
                  width: STOP,
                  height: STOP,
                  borderRadius: STOP / 2,
                  borderWidth: 2.5,
                  borderColor: colors.trip,
                  backgroundColor: colors.bg,
                }}
              />
            ))}
            <Animated.View style={plane}>
              <PlaneIcon size={21} color={colors.onAccent} strokeWidth={2.1} />
            </Animated.View>
          </>
        ) : null}
      </View>
      <View className="flex-row">
        {names.map((name, i) => (
          <Text
            key={`${i}-${name}`}
            numberOfLines={1}
            className="flex-1 px-1 text-center font-semibold text-sm"
            style={{ color: i === index ? colors.trip : colors.muted }}
          >
            {name}
          </Text>
        ))}
      </View>
      <View className="absolute inset-0 flex-row">
        {names.map((name, i) => (
          <Pressable
            key={`${i}-${name}`}
            accessibilityRole="button"
            accessibilityLabel={fmt(t.see, { name })}
            accessibilityState={{ selected: i === index }}
            onPress={() => onPress(i)}
            className="flex-1"
          />
        ))}
      </View>
    </View>
  );
}

/** « 280 – 450 € » (en anglais : « €280 – 450 »). */
function range(min: number, max: number, currency: string) {
  const whole = (value: number) => money(Math.round(value) * 100, currency);
  const bare = (value: number) =>
    new Intl.NumberFormat(deviceLocale).format(Math.round(value));
  if (Math.round(min) >= Math.round(max)) return whole(max);
  return deviceLocale === "fr"
    ? `${bare(min)} – ${whole(max)}`
    : `${whole(min)} – ${bare(max)}`;
}

function IdeaCard({
  idea,
  currency,
}: {
  idea: DestinationIdea;
  currency: string;
}) {
  const t = useTravelOwnT();
  const { colors } = useTheme();
  return (
    <ToneBlock grow tone="trip" icon={PlaneIcon} title={idea.country}>
      <View className="gap-5 pb-1 pt-1">
        <View className="gap-2">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-display text-[32px] leading-10 tracking-tight text-fg"
          >
            {idea.destination}
          </Text>
          <Text className="text-base leading-6 text-soft">{idea.reason}</Text>
        </View>
        <View className="flex-row gap-5">
          <Fact
            label={t.budget}
            value={range(idea.budgetMin, idea.budgetMax, currency)}
          />
          <Fact label={t.period} value={idea.bestPeriod} />
        </View>
        <ThreadList
          color={colors.trip}
          items={idea.highlights.slice(0, 3).map((highlight, i) => ({
            key: `${i}-${highlight}`,
            content: <Text className="text-base text-fg">{highlight}</Text>,
          }))}
        />
      </View>
    </ToneBlock>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 gap-0.5">
      <Text className="text-xs text-muted">{label}</Text>
      <Text
        numberOfLines={2}
        className="font-display text-xl leading-7 tracking-tight text-trip"
      >
        {value}
      </Text>
    </View>
  );
}

import {
  Fragment,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";

import { NECK, OutlineNeck } from "./neck";

/** Marge de l'écran (`Page`), et bout de la carte suivante qui dépasse. */
const MARGIN = 20;
const PEEK = 18;

export type CardSliderHandle = { goTo: (index: number) => void };

/**
 * Cartes côte à côte, reliées par une attache, une à la fois ; toutes à la hauteur de la plus
 * longue (`ToneBlock grow`).
 */
export function CardSlider<T>({
  ref,
  items,
  keyOf,
  render,
  start = 0,
  onIndex,
}: {
  ref?: Ref<CardSliderHandle>;
  items: readonly T[];
  keyOf: (item: T) => string;
  render: (item: T) => ReactNode;
  /** Première carte affichée. */
  start?: number;
  onIndex: (index: number) => void;
}) {
  const { width: screen } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [first] = useState(start);
  const single = items.length === 1;
  const width = screen - MARGIN * 2 - (NECK + PEEK - MARGIN);
  const step = width + NECK;

  useImperativeHandle(ref, () => ({
    goTo: (index) =>
      scroll.current?.scrollTo({ x: index * step, animated: true }),
  }));

  // Une seule carte : rien à faire glisser, elle prend la largeur des autres blocs.
  if (single) return <View>{render(items[0])}</View>;

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={step}
      disableIntervalMomentum
      contentOffset={{ x: first * step, y: 0 }}
      scrollEventThrottle={32}
      onScroll={(e) =>
        onIndex(
          Math.min(
            items.length - 1,
            Math.max(0, Math.round(e.nativeEvent.contentOffset.x / step)),
          ),
        )
      }
      style={{ marginHorizontal: -MARGIN }}
      contentContainerStyle={{ paddingHorizontal: MARGIN }}
    >
      {items.map((item, i) => (
        <Fragment key={keyOf(item)}>
          {i > 0 ? <OutlineNeck side /> : null}
          <View style={{ width }}>{render(item)}</View>
        </Fragment>
      ))}
    </ScrollView>
  );
}

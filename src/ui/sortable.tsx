import * as Haptics from "expo-haptics";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  FadeInDown,
  scrollTo,
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withSpring,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";

/** Le défilement de l'écran, pour qu'il suive une carte glissée vers un bord (`Screen`). */
export const ScrollContext = createContext<{
  ref: AnimatedRef<Animated.ScrollView>;
  offset: SharedValue<number>;
} | null>(null);

type Heights = Record<string, number>;

const SLIDE = { mass: 1, damping: 27, stiffness: 260 };
/** Près d'un bord, l'écran défile (distance au bord, vitesse par image). */
const EDGE = 90;
const SPEED = 9;

/** Haut d'un élément quand la liste est dans cet ordre. */
function topOf(id: string, order: string[], heights: Heights, gap: number) {
  "worklet";
  let top = 0;
  for (const key of order) {
    if (key === id) return top;
    top += (heights[key] ?? 0) + gap;
  }
  return top;
}

/** L'ordre obtenu si l'élément tenu est lâché à cette hauteur. */
function orderAt(
  id: string,
  y: number,
  order: string[],
  heights: Heights,
  gap: number,
) {
  "worklet";
  const others = order.filter((key) => key !== id);
  let top = 0;
  let index = 0;
  for (const key of others) {
    const height = heights[key] ?? 0;
    if (y < top + height / 2) break;
    top += height + gap;
    index += 1;
  }
  return [...others.slice(0, index), id, ...others.slice(index)];
}

const lifted = () =>
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
const swapped = () => void Haptics.selectionAsync();

/**
 * Liste à réordonner : on maintient un élément, il se soulève, les autres lui font de la place.
 * L'ordre du rendu ne change jamais pendant la vie de la liste (les éléments sont seulement
 * décalés) : rien ne clignote au moment de poser.
 */
export function SortableList({
  ids,
  gap,
  onReorder,
  render,
}: {
  ids: string[];
  gap: number;
  onReorder: (ids: string[]) => void;
  render: (id: string) => ReactNode;
}) {
  const scroll = useContext(ScrollContext);
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();

  // Ordre du rendu : refait seulement si un élément arrive ou part.
  const [base, setBase] = useState(ids);
  if (base.length !== ids.length || ids.some((id) => !base.includes(id)))
    setBase(ids);

  // La dernière carte tenue reste au-dessus, le temps de se poser.
  const [top, setTop] = useState<string | null>(null);
  const order = useSharedValue(ids);
  const heights = useSharedValue<Heights>({});
  const active = useSharedValue<string | null>(null);
  const y = useSharedValue(0);
  const start = useSharedValue(0);
  const startScroll = useSharedValue(0);
  const moved = useSharedValue(0);
  const finger = useSharedValue(0);

  const signature = ids.join();
  useEffect(() => {
    order.set(signature.split(","));
  }, [signature, order]);

  /** Place l'élément tenu sous le doigt, et l'ordre qui en découle. */
  const follow = () => {
    "worklet";
    const id = active.get();
    if (id === null) return;
    const now = order.get();
    const sizes = heights.get();
    const max = topOf(now[now.length - 1], now, sizes, gap);
    const last = max + (sizes[now[now.length - 1]] ?? 0) - (sizes[id] ?? 0);
    const scrolled = (scroll?.offset.get() ?? 0) - startScroll.get();
    const to = start.get() + moved.get() + scrolled;
    y.set(Math.min(last + 12, Math.max(-12, to)));
    const next = orderAt(id, y.get(), now, sizes, gap);
    if (next.join() !== now.join()) {
      order.set(next);
      scheduleOnRN(swapped);
    }
  };

  const edges = useFrameCallback(() => {
    "worklet";
    const id = active.get();
    if (id === null || !scroll) return;
    const now = order.get();
    const top = insets.top + 64 + EDGE;
    const bottom = screen - insets.bottom - 64 - EDGE;
    const at = finger.get();
    const offset = scroll.offset.get();
    if (at < top && offset > 0 && now[0] !== id)
      scrollTo(scroll.ref, 0, Math.max(0, offset - SPEED), false);
    else if (at > bottom && now[now.length - 1] !== id)
      scrollTo(scroll.ref, 0, offset + SPEED, false);
    follow();
  }, false);

  const drop = (next: string[]) => {
    edges.setActive(false);
    if (next.join() !== signature) onReorder(next);
  };
  const pick = (id: string) => {
    setTop(id);
    lifted();
    edges.setActive(true);
  };

  return (
    <View style={{ gap }}>
      {base.map((id, i) => (
        <SortableItem
          key={id}
          id={id}
          index={i}
          above={top === id}
          base={base}
          gap={gap}
          order={order}
          heights={heights}
          active={active}
          y={y}
          onPick={(at) => {
            "worklet";
            active.set(id);
            start.set(topOf(id, order.get(), heights.get(), gap));
            y.set(start.get());
            startScroll.set(scroll?.offset.get() ?? 0);
            moved.set(0);
            finger.set(at);
            scheduleOnRN(pick, id);
          }}
          onMove={(by, at) => {
            "worklet";
            moved.set(by);
            finger.set(at);
            follow();
          }}
          onDrop={() => {
            "worklet";
            active.set(null);
            scheduleOnRN(drop, order.get());
          }}
        >
          {render(id)}
        </SortableItem>
      ))}
    </View>
  );
}

function SortableItem({
  id,
  index,
  above,
  base,
  gap,
  order,
  heights,
  active,
  y,
  onPick,
  onMove,
  onDrop,
  children,
}: {
  id: string;
  index: number;
  above: boolean;
  base: string[];
  gap: number;
  order: SharedValue<string[]>;
  heights: SharedValue<Heights>;
  active: SharedValue<string | null>;
  y: SharedValue<number>;
  onPick: (at: number) => void;
  onMove: (by: number, at: number) => void;
  onDrop: () => void;
  children: ReactNode;
}) {
  const shift = useSharedValue(0);
  const lift = useSharedValue(0);

  useAnimatedReaction(
    () => {
      const sizes = heights.get();
      const natural = topOf(id, base, sizes, gap);
      const held = active.get() === id;
      return {
        held,
        order: order.get().join(),
        to: (held ? y.get() : topOf(id, order.get(), sizes, gap)) - natural,
      };
    },
    (now, before) => {
      if (now.held) shift.set(now.to);
      // Une carte qui change de hauteur se replace net ; un changement d'ordre glisse.
      else if (before && (before.held || before.order !== now.order))
        shift.set(withSpring(now.to, SLIDE));
      else if (before && before.to !== now.to) shift.set(now.to);
      else if (!before) shift.set(now.to);
      if (now.held !== (before?.held ?? false))
        lift.set(withTiming(now.held ? 1 : 0, { duration: 220 }));
    },
  );

  const pan = usePanGesture({
    // Un glissement direct reste un défilement de la page.
    activateAfterLongPress: 260,
    onActivate: (e) => {
      "worklet";
      if (active.get() === null) onPick(e.absoluteY);
    },
    onUpdate: (e) => {
      "worklet";
      if (active.get() === id) onMove(e.translationY, e.absoluteY);
    },
    onFinalize: () => {
      "worklet";
      if (active.get() === id) onDrop();
    },
  });

  const place = useAnimatedStyle(() => ({
    transform: [{ translateY: shift.get() }, { scale: 1 + lift.get() * 0.035 }],
  }));
  const plate = useAnimatedStyle(() => ({
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    opacity: lift.get(),
  }));

  const measure = (height: number) =>
    scheduleOnUI(() => {
      "worklet";
      if (heights.get()[id] !== height)
        heights.set({ ...heights.get(), [id]: height });
    });

  return (
    // `box-none` : sa place d'origine, vide, ne doit pas bloquer la carte venue dessus.
    <View pointerEvents="box-none" style={{ zIndex: above ? 1 : 0 }}>
      <Animated.View style={place}>
        <GestureDetector gesture={pan}>
          <View
            collapsable={false}
            onLayout={(e) => measure(e.nativeEvent.layout.height)}
          >
            {/* Fond plein quand elle est soulevée : on ne lit pas les autres au travers. */}
            <Animated.View style={plate}>
              <View className="flex-1 rounded-4xl bg-bg" />
            </Animated.View>
            <Animated.View
              entering={FadeInDown.delay(index * 60).duration(300)}
            >
              {children}
            </Animated.View>
          </View>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}

import { hideAsync, setOptions } from "expo-splash-screen";
import { useEffect, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useT } from "@/i18n";
import { useProfileT } from "@/i18n/profile-messages";
import { MODULE_RING } from "@/onboarding/model";
import { useTheme } from "@/theme/theme";

import { Backdrop } from "./backdrop";
import { bottomSpace } from "./bottom-space";
import { BubbleIcon } from "./bubble-icon";
import { Button } from "./button";
import { Entity } from "./entity";
import { LiquidButton } from "./liquid-button";
import { Clock, MotionView, swing, useClock } from "./motion";

/** La bulle : même taille et même place que l'image du splash natif (app.json). */
const BODY = 128;
const DROP = 38;
/** Rayon de la ronde des six modules. */
const RING = 114;
const BOX = (RING + DROP) * 2;

/** Déroulé (ms) : les gouttes jaillissent, puis le nom monte. */
const BURST = 180;
const STEP = 55;
const FLIGHT = 620;
const WORD = 560;
/** Durée minimale avant la sortie : le temps que la scène se lise. */
const SCENE = 1650;
/** Sortie : les gouttes rentrent, puis la bulle s'ouvre sur l'app. */
const SWALLOW = 460;
const OPEN = 520;

setOptions({ duration: 180, fade: true });

const AnimatedPath = Animated.createAnimatedComponent(Path);

const clamp = (v: number) => {
  "worklet";
  return Math.min(1, Math.max(0, v));
};
/** Arrivée avec un léger dépassement. */
const overshoot = (v: number) => {
  "worklet";
  const p = clamp(v) - 1;
  return 1 + 2.4 * p * p * p + 1.4 * p * p;
};

/** Position et taille de la goutte `i`, autour du centre. */
function place(time: number, swallow: number, i: number) {
  "worklet";
  const flight = (time - BURST - i * STEP) / FLIGHT;
  const back = clamp(swallow * 1.5 - i * 0.1);
  const inward = back * back * (3 - 2 * back);
  const calmIn = clamp(flight);
  const radius =
    (RING * overshoot(flight) + Math.sin(time / 620 + i * 1.9) * 4 * calmIn) *
    (1 - inward);
  const angle =
    -Math.PI / 2 +
    (i * Math.PI) / 3 -
    1.7 * Math.pow(1 - calmIn, 3) +
    time * 0.00034 +
    inward * 1.5;
  return {
    x: radius * Math.cos(angle),
    y: radius * Math.sin(angle),
    size: (0.6 + 0.4 * (1 - Math.pow(1 - calmIn, 3))) * (1 - 0.45 * inward),
  };
}

/** Matière étirée entre la bulle (au centre) et une goutte : s'affine, puis se rompt. */
function neck(x: number, y: number, r2: number) {
  "worklet";
  const r1 = BODY / 2 - 3;
  const d = Math.hypot(x, y);
  const reach = r1 + r2 + 24;
  if (d < r1 - r2 + 2 || d > reach) return "M0 0";
  const v = 0.72 * (1 - Math.pow((d - r1 + r2) / (reach - r1 + r2), 4));
  const to = Math.atan2(y, x);
  // Les deux cercles se recoupent : l'attache part de leurs points communs.
  const joined = d < r1 + r2;
  const u1 = joined ? Math.acos((r1 * r1 + d * d - r2 * r2) / (2 * r1 * d)) : 0;
  const u2 = joined ? Math.acos((r2 * r2 + d * d - r1 * r1) / (2 * r2 * d)) : 0;
  const spread = Math.acos(clamp((r1 - r2) / d));
  const a1 = u1 + (spread - u1) * v;
  const a2 = Math.PI - u2 - (Math.PI - u2 - spread) * v;
  const c = BOX / 2;
  const at = (cx: number, cy: number, a: number, r: number) => ({
    x: cx + Math.cos(a) * r,
    y: cy + Math.sin(a) * r,
  });
  const p1 = at(c, c, to + a1, r1);
  const p2 = at(c, c, to - a1, r1);
  const p3 = at(c + x, c + y, to + a2, r2);
  const p4 = at(c + x, c + y, to - a2, r2);
  const pull =
    Math.min(v * 2.4, Math.hypot(p1.x - p3.x, p1.y - p3.y) / (r1 + r2)) *
    Math.min(1, (d * 2) / (r1 + r2));
  const h1 = at(p1.x, p1.y, to + a1 - Math.PI / 2, r1 * pull);
  const h2 = at(p2.x, p2.y, to - a1 + Math.PI / 2, r1 * pull);
  const h3 = at(p3.x, p3.y, to + a2 + Math.PI / 2, r2 * pull);
  const h4 = at(p4.x, p4.y, to - a2 - Math.PI / 2, r2 * pull);
  return `M${p1.x} ${p1.y}C${h1.x} ${h1.y} ${h3.x} ${h3.y} ${p3.x} ${p3.y}L${p4.x} ${p4.y}C${h4.x} ${h4.y} ${h2.x} ${h2.y} ${p2.x} ${p2.y}Z`;
}

/**
 * Ouverture de l'app, au-dessus de la navigation. Le splash natif montre la bulle immobile ;
 * elle prend vie au même endroit, libère ses six modules (qui tournent tant que le profil
 * charge), puis les avale et s'ouvre sur l'app.
 * `cold` : lancement de l'app (suite du splash natif) ; sinon, arrivée après la connexion.
 */
export function Splash({
  ready,
  cold,
  onDone,
  failed,
  onRetry,
  onLeave,
}: {
  ready: boolean;
  cold: boolean;
  onDone: () => void;
  /** Le profil ne charge pas : on propose de réessayer ou de sortir. */
  failed: boolean;
  onRetry: () => void;
  onLeave: () => void;
}) {
  // L'horloge ne part qu'une fois l'image native retirée.
  const [live, setLive] = useState(!cold);
  useEffect(() => {
    if (cold) void hideAsync().finally(() => setLive(true));
  }, [cold]);
  return (
    <Clock active={live}>
      <Scene ready={ready && live} live={live} cold={cold} onDone={onDone} />
      {failed ? <Offline onRetry={onRetry} onLeave={onLeave} /> : null}
    </Clock>
  );
}

function Offline({
  onRetry,
  onLeave,
}: {
  onRetry: () => void;
  onLeave: () => void;
}) {
  const t = useT().common;
  const leave = useProfileT().page.signOut;
  const insets = useSafeAreaInsets();
  return (
    <View
      className="absolute inset-x-0 bottom-0 gap-3 px-5"
      style={{ paddingBottom: bottomSpace(insets.bottom) }}
    >
      <Text
        accessibilityRole="alert"
        className="pb-2 text-center text-base text-soft"
      >
        {t.offline}
      </Text>
      <Button label={leave} variant="ghost" onPress={onLeave} />
      <LiquidButton label={t.retry} onPress={onRetry} />
    </View>
  );
}

function Scene({
  ready,
  live,
  cold,
  onDone,
}: {
  ready: boolean;
  live: boolean;
  cold: boolean;
  onDone: () => void;
}) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const clock = useClock();
  const swallow = useSharedValue(0);
  const open = useSharedValue(0);
  // Après une connexion, l'écran se couvre avant que l'accueil n'apparaisse dessous.
  const arrive = useSharedValue(cold ? 1 : 0);
  useEffect(() => arrive.set(withTiming(1, { duration: 120 })), [arrive]);

  const [played, setPlayed] = useState(false);
  useEffect(() => {
    if (!live) return;
    const timer = setTimeout(() => setPlayed(true), SCENE);
    return () => clearTimeout(timer);
  }, [live]);

  const leaving = ready && played;
  useEffect(() => {
    if (!leaving) return;
    swallow.set(withTiming(1, { duration: SWALLOW, easing: Easing.linear }));
    open.set(
      withDelay(
        SWALLOW - 130,
        withTiming(1, { duration: OPEN, easing: Easing.in(Easing.quad) }),
      ),
    );
    const timer = setTimeout(onDone, SWALLOW + OPEN);
    return () => clearTimeout(timer);
  }, [leaving, swallow, open, onDone]);

  const cover = (Math.hypot(width, height) / BODY) * 1.3;

  const veil = useAnimatedStyle(() => ({
    opacity: arrive.get() * (1 - clamp((open.get() - 0.3) / 0.6)),
  }));
  const backdrop = useAnimatedStyle(() => ({
    opacity: clamp(clock.get() / 700),
  }));
  const body = useAnimatedStyle(() => {
    const time = clock.get();
    // Elle se ramasse, se détend en libérant les gouttes, et gonfle en les avalant.
    const crouch = Math.sin(clamp(time / 300) * Math.PI) * 0.12;
    const kick = clamp((time - 300) / 700);
    const bounce = Math.sin(kick * Math.PI * 3) * (1 - kick) * 0.07;
    const s = swallow.get();
    const gulp = Math.sin(clamp((s - 0.25) / 0.75) * Math.PI * 0.5) * 0.14;
    const o = open.get();
    return {
      opacity: 1 - clamp((o - 0.35) / 0.6),
      transform: [
        { scale: (1 - crouch + bounce + gulp) * (1 + o * o * cover) },
      ],
    };
  });

  const voice = useAnimatedStyle(() => ({
    opacity: 1 - clamp((open.get() - 0.2) / 0.3),
  }));

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={leaving ? "none" : "auto"}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Armoni"
    >
      <MotionView
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.bg, overflow: "hidden" },
          veil,
        ]}
      >
        <MotionView style={[StyleSheet.absoluteFill, backdrop]}>
          <Backdrop />
        </MotionView>
      </MotionView>

      <View style={CENTER}>
        <View style={{ width: BOX, height: BOX }}>
          <Svg width={BOX} height={BOX} style={{ position: "absolute" }}>
            {MODULE_RING.map((module, i) => (
              <Neck
                key={module.key}
                index={i}
                color={colors[module.tone]}
                clock={clock}
                swallow={swallow}
              />
            ))}
          </Svg>
          {MODULE_RING.map((module, i) => (
            <Drop key={module.key} index={i} clock={clock} swallow={swallow}>
              <BubbleIcon tone={module.tone} icon={module.icon} size={DROP} />
            </Drop>
          ))}
        </View>
      </View>

      <View style={CENTER}>
        <View style={{ transform: [{ translateY: RING + DROP + 46 }] }}>
          <Wordmark clock={clock} swallow={swallow} color={colors.fg} />
        </View>
      </View>

      {/* Devant tout le reste : c'est elle qui avale, puis qui s'ouvre. */}
      <View style={CENTER}>
        <MotionView style={[{ width: BODY, height: BODY }, body]}>
          <Entity size={BODY} lively>
            <MotionView style={voice}>
              <Voice clock={clock} />
            </MotionView>
          </Entity>
        </MotionView>
      </View>
    </View>
  );
}

const CENTER = {
  ...StyleSheet.absoluteFill,
  alignItems: "center",
  justifyContent: "center",
} as const;

type Timeline = { clock: SharedValue<number>; swallow: SharedValue<number> };

function Neck({
  index,
  color,
  clock,
  swallow,
}: Timeline & { index: number; color: string }) {
  const props = useAnimatedProps(() => {
    const p = place(clock.get(), swallow.get(), index);
    return { d: neck(p.x, p.y, (DROP / 2 - 1) * p.size) };
  });
  return <AnimatedPath animatedProps={props} fill={color} />;
}

function Drop({
  index,
  clock,
  swallow,
  children,
}: Timeline & { index: number; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => {
    const p = place(clock.get(), swallow.get(), index);
    return {
      // Avalée : elle ne doit pas réapparaître quand la bulle s'efface.
      opacity: swallow.get() > 0.99 ? 0 : 1,
      transform: [{ translateX: p.x }, { translateY: p.y }, { scale: p.size }],
    };
  });
  return <MotionView style={[DROP_SPOT, style]}>{children}</MotionView>;
}

const DROP_SPOT = {
  position: "absolute",
  left: (BOX - DROP) / 2,
  top: (BOX - DROP) / 2,
} as const;

/** Le nom : les lettres montent l'une après l'autre, puis suivent les gouttes dans la bulle. */
function Wordmark({ clock, swallow, color }: Timeline & { color: string }) {
  return (
    <View style={{ flexDirection: "row" }}>
      {[..."Armoni"].map((letter, i) => (
        <Letter
          key={i}
          index={i}
          letter={letter}
          clock={clock}
          swallow={swallow}
          color={color}
        />
      ))}
    </View>
  );
}

function Letter({
  index,
  letter,
  clock,
  swallow,
  color,
}: Timeline & { index: number; letter: string; color: string }) {
  const style = useAnimatedStyle(() => {
    const t = (clock.get() - WORD - index * 60) / 520;
    const s = clamp(swallow.get() * 1.8);
    return {
      opacity: clamp(t * 1.6) * (1 - s),
      transform: [
        { translateY: (1 - overshoot(t)) * 34 - s * s * 46 },
        { scale: (0.7 + 0.3 * overshoot(t)) * (1 - 0.25 * s) },
      ],
    };
  });
  return (
    <MotionView style={style}>
      <Text
        style={{
          fontFamily: "Outfit_600SemiBold",
          fontSize: 42,
          lineHeight: 54,
          letterSpacing: 0.5,
          color,
        }}
      >
        {letter}
      </Text>
    </MotionView>
  );
}

/** L'onde de `WaveIcon` (mêmes mesures, même relief), dont les barres parlent. */
const UNIT = (BODY * 0.44) / 24;
const BARS = [4, 10, 6, 12, 4];

function Voice({ clock }: { clock: SharedValue<number> }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: UNIT * 1.8,
        transform: [{ translateX: UNIT }],
      }}
    >
      {BARS.map((length, i) => (
        <Bar key={i} index={i} length={length} clock={clock} />
      ))}
    </View>
  );
}

function Bar({
  index,
  length,
  clock,
}: {
  index: number;
  length: number;
  clock: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [
      { scaleY: 1 - 0.5 * swing(clock.get(), 300 + ((index * 3) % 5) * 55) },
    ],
  }));
  const bar = {
    width: UNIT * 2.2,
    height: UNIT * (length + 2.2),
    borderRadius: UNIT * 1.1,
  };
  return (
    <MotionView style={style}>
      <View
        style={{
          ...bar,
          position: "absolute",
          left: 1,
          top: 1,
          backgroundColor: "rgba(0,0,0,0.25)",
        }}
      />
      <View style={{ ...bar, backgroundColor: "rgba(255,255,255,0.92)" }} />
    </MotionView>
  );
}

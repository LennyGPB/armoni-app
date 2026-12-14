import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { FadeOutUp, ZoomIn } from "react-native-reanimated";

import { Entity } from "@/ui/entity";

import { MODULE_LIST } from "./model";

const ICONS = MODULE_LIST.map((m) => m.icon);
/** Une icône toutes les 2 s. */
const STEP_MS = 2000;

/**
 * Grande entité de l'accueil de l'onboarding : les pictogrammes des modules émergent
 * de la matière l'un après l'autre (ils gonflent, puis s'envolent et se fondent).
 */
export function WelcomeEntity() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % ICONS.length),
      STEP_MS,
    );
    return () => clearInterval(timer);
  }, []);
  const Icon = ICONS[index];
  return (
    <Entity size="xl" lively>
      <View style={{ width: 64, height: 64 }}>
        <Animated.View
          key={index}
          entering={ZoomIn.springify().damping(12).delay(150)}
          exiting={FadeOutUp.duration(400)}
          style={{ position: "absolute" }}
        >
          {/* Relief : ombre décalée sous le trait nacré. */}
          <View style={{ position: "absolute", left: 2, top: 3 }}>
            <Icon size={64} color="rgba(0,0,0,0.25)" strokeWidth={1.8} />
          </View>
          <Icon size={64} color="rgba(255,255,255,0.92)" strokeWidth={1.8} />
        </Animated.View>
      </View>
    </Entity>
  );
}

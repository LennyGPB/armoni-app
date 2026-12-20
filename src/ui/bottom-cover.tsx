import { View } from "react-native";

import { Backdrop } from "./backdrop";

/**
 * Cache le contenu qui défile sous un bouton collé en bas : il disparaît derrière le bouton et
 * ne ressort pas dessous. Le fond de l'écran est redessiné à l'identique, rien ne se voit.
 */
export function BottomCover({
  height,
  screen,
}: {
  /** Du bas de l'écran au milieu du bouton. */
  height: number;
  /** Hauteur de l'écran : le dégradé du fond s'y cale. */
  screen: number;
}) {
  if (screen === 0) return null;
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 bottom-0 overflow-hidden bg-bg"
      style={{ height }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: screen,
        }}
      >
        <Backdrop />
      </View>
    </View>
  );
}

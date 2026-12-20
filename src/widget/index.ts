import { Platform, TurboModuleRegistry } from "react-native";

import type { WidgetState } from "./day";

/** Android seulement, et seulement dans une version qui contient le module natif. */
export const widgetAvailable =
  Platform.OS === "android" &&
  TurboModuleRegistry.get("AndroidWidget") !== null;

// Chargé à la demande : la bibliothèque lève une erreur si son module natif est absent.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const handler = () => require("./handler") as typeof import("./handler");

export function registerWidget() {
  if (widgetAvailable) handler().register();
}

/** Redessine le widget posé sur l'écran d'accueil du téléphone (sans effet s'il n'y en a pas). */
export function drawWidget(state: WidgetState) {
  if (widgetAvailable)
    void handler()
      .draw(state)
      .catch(() => undefined);
}

/** Demande au téléphone de poser le widget ; faux si son écran d'accueil ne sait pas faire. */
export const pinWidget = () =>
  widgetAvailable
    ? handler()
        .pin()
        .catch(() => false)
    : Promise.resolve(false);

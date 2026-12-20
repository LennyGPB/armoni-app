"use no memo";
import {
  registerWidgetTaskHandler,
  requestPinWidget,
  requestWidgetUpdate,
  type WidgetTaskHandlerProps,
} from "react-native-android-widget";

import { PREF_KEYS, readPref } from "@/lib/prefs";

import { loadDay, saveRow, sortRows, type WidgetState } from "./day";
import { DayWidget } from "./day-widget";
import { notifyWrite } from "./events";

/** Nom déclaré dans app.json. */
const WIDGET = "Today";

/** Clair et sombre : le téléphone choisit, sauf si un mode est fixé dans l'app. */
function view(state: WidgetState) {
  const mode = readPref(PREF_KEYS.themeMode);
  const light = <DayWidget state={state} scheme="light" />;
  const dark = <DayWidget state={state} scheme="dark" />;
  return mode === "light"
    ? { light, dark: light }
    : mode === "dark"
      ? { light: dark, dark }
      : { light, dark };
}

/** Dernier état affiché : deux touchers de suite s'ajoutent, même avant la réponse du serveur. */
let shown: WidgetState | null = null;
let running = 0;

async function toggle({
  clickActionData,
  renderWidget,
}: WidgetTaskHandlerProps) {
  const { id, kind, rows: sent } = clickActionData ?? {};
  const rows =
    running > 0 && shown?.status === "ready"
      ? shown.rows
      : ((sent ?? []) as Extract<WidgetState, { status: "ready" }>["rows"]);
  const row = rows.find((r) => r.id === id && r.kind === kind);
  if (!row) return;
  shown = {
    status: "ready",
    rows: sortRows(rows.map((r) => (r === row ? { ...r, done: !r.done } : r))),
  };
  renderWidget(view(shown));
  running++;
  try {
    await saveRow(row, !row.done).catch(() => undefined);
  } finally {
    running--;
  }
  notifyWrite();
  // Le dernier toucher relit la vraie journée (un refus du serveur remet donc la coche).
  if (running > 0) return;
  const fresh = await loadDay();
  if (running > 0) return;
  // Hors ligne : rien n'a été enregistré, on revient à ce qui était affiché avant.
  shown = fresh.status === "offline" ? { status: "ready", rows } : fresh;
  renderWidget(view(shown));
}

export function register() {
  registerWidgetTaskHandler(async (props) => {
    if (props.widgetAction === "WIDGET_DELETED") return;
    if (props.widgetAction === "WIDGET_CLICK" && props.clickAction === "toggle")
      return toggle(props);
    const fresh = await loadDay();
    // Mise à jour périodique sans réseau : l'ancien affichage vaut mieux qu'une erreur.
    if (fresh.status === "offline" && props.widgetAction === "WIDGET_UPDATE")
      return;
    shown = fresh;
    props.renderWidget(view(fresh));
  });
}

export async function draw(state: WidgetState) {
  if (running > 0) return;
  shown = state;
  await requestWidgetUpdate({
    widgetName: WIDGET,
    renderWidget: () => view(state),
  });
}

export const pin = () => requestPinWidget({ widgetName: WIDGET });

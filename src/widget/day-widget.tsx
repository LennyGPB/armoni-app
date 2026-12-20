"use no memo";
// Pas de React ici : ces composants sont appelés comme de simples fonctions par la bibliothèque,
// qui les dessine dans une image. Ni hooks, ni classes, ni couleurs du thème courant.
import {
  FlexWidget,
  ListWidget,
  SvgWidget,
  TextWidget,
  type ColorProp,
} from "react-native-android-widget";

import { widgetMessages } from "@/i18n/widget-messages";
import { PALETTE, type Scheme } from "@/theme/palette";
import {
  bodyPath,
  GLOW,
  MARK,
  markPath,
  SMALL_RIMS,
  STOPS,
} from "@/ui/logo-shape";

import type { WidgetRow, WidgetState } from "./day";

const TITLE = "Outfit_600SemiBold";
const TEXT = "Inter_500Medium";
const TONE = { task: "accent", workout: "sport", habit: "routine" } as const;

const color = (hex: string) => hex as ColorProp;

/** Logo figé (au temps 0), dessin des petites tailles. */
const LOGO = (() => {
  const r = 47;
  const rims = SMALL_RIMS.map(
    (rim) =>
      `<path d="${bodyPath(0, 1, r * (1 - rim.width / 2))}" fill="none" stroke="${rim.color}" stroke-opacity="${rim.opacity}" stroke-width="${rim.width * r}"/>`,
  ).join("");
  const stops = STOPS.map(
    ([at, tone]) => `<stop offset="${at}" stop-color="${tone}"/>`,
  ).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-52 -52 104 104"><defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${GLOW.cx * r}" cy="${GLOW.cy * r}" r="${GLOW.r * r}">${stops}</radialGradient></defs><path d="${bodyPath(0, 1, r)}" fill="url(#g)"/>${rims}<path d="${markPath(0, 1, r, true)}" fill="${MARK}"/></svg>`;
})();

/** La case de l'app : une goutte, pleine une fois cochée. */
const drop = (done: boolean, tone: string, ring: string, bg: string) => {
  const shape =
    "M20 2.5c10.6 0 17.5 6.6 17.5 16.6 0 10.900-7.200 18.400-17.900 18.400C9 37.500 2.500 30.600 2.500 20.400 2.500 9.600 9.300 2.500 20 2.500z";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${
    done
      ? `<path d="${shape}" fill="${tone}"/><path d="M13 20.500l5 5 9.500-10.500" fill="none" stroke="${bg}" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="${shape}" fill="none" stroke="${ring}" stroke-width="2.600"/>`
  }</svg>`;
};

const mic = (tone: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 3.500a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" fill="none" stroke="${tone}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function Row({
  row,
  rows,
  scheme,
}: {
  row: WidgetRow;
  rows: WidgetRow[];
  scheme: Scheme;
}) {
  const c = PALETTE[scheme];
  const t = widgetMessages();
  return (
    <FlexWidget
      clickAction="toggle"
      // L'état affiché part avec le toucher : la coche répond tout de suite, app fermée comprise.
      clickActionData={{ id: row.id, kind: row.kind, rows }}
      accessibilityLabel={(row.done ? t.uncheck : t.check).replace(
        "{title}",
        row.title,
      )}
      style={{
        width: "match_parent",
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 7,
      }}
    >
      <SvgWidget
        svg={drop(
          row.done,
          c[TONE[row.kind]],
          scheme === "dark" ? "#4a4a4a" : "#c4c4c4",
          c.bg,
        )}
        style={{ width: 30, height: 30 }}
      />
      <FlexWidget style={{ flex: 1, marginLeft: 12 }}>
        <TextWidget
          text={row.title}
          maxLines={1}
          truncate="END"
          style={{
            fontFamily: TEXT,
            fontSize: 15,
            color: color(row.done ? c.muted : c.fg),
          }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

/** Le widget « Aujourd'hui » : la journée à cocher, et un bouton pour parler à Armoni. */
export function DayWidget({
  state,
  scheme,
}: {
  state: WidgetState;
  scheme: Scheme;
}) {
  const c = PALETTE[scheme];
  const t = widgetMessages();
  const rows = state.status === "ready" ? state.rows : [];
  const done = rows.filter((row) => row.done).length;
  const message =
    state.status === "signedOut"
      ? t.signedOut
      : state.status === "offline"
        ? t.offline
        : rows.length === 0
          ? t.free
          : null;
  return (
    <FlexWidget
      style={{
        width: "match_parent",
        height: "match_parent",
        backgroundColor: color(c.bg),
        borderRadius: 28,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 8,
      }}
    >
      <FlexWidget
        style={{
          width: "match_parent",
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <FlexWidget
          clickAction="OPEN_APP"
          accessibilityLabel={t.open}
          style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
        >
          <SvgWidget svg={LOGO} style={{ width: 30, height: 30 }} />
          <TextWidget
            text={rows.length > 0 && done === rows.length ? t.allDone : t.today}
            maxLines={1}
            style={{
              fontFamily: TITLE,
              fontSize: 18,
              color: color(c.fg),
              marginLeft: 10,
            }}
          />
          <TextWidget
            text={rows.length > 0 ? `${done}/${rows.length}` : ""}
            style={{
              fontFamily: TEXT,
              fontSize: 13,
              color: color(c.muted),
              marginLeft: 8,
            }}
          />
        </FlexWidget>
        {state.status === "signedOut" ? null : (
          <FlexWidget
            clickAction="OPEN_URI"
            clickActionData={{ uri: "armoni://dump?voice=1" }}
            accessibilityLabel={t.talk}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: color(c.accent),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SvgWidget
              svg={mic(c.onAccent)}
              style={{ width: 22, height: 22 }}
            />
          </FlexWidget>
        )}
      </FlexWidget>
      {message ? (
        <FlexWidget
          clickAction={state.status === "offline" ? "refresh" : "OPEN_APP"}
          style={{
            width: "match_parent",
            flex: 1,
            justifyContent: "center",
          }}
        >
          <TextWidget
            text={message}
            maxLines={2}
            style={{ fontFamily: TEXT, fontSize: 15, color: color(c.soft) }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ width: "match_parent", flex: 1, marginTop: 6 }}>
          <ListWidget>
            {rows.map((row) => (
              <Row
                key={`${row.kind}:${row.id}`}
                row={row}
                rows={rows}
                scheme={scheme}
              />
            ))}
          </ListWidget>
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

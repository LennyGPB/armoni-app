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
import { mix, PALETTE, type Scheme } from "@/theme/palette";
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

const PAD = 16;
const HEADER = 48;
/** Hauteur d'une ligne : elle grandit pour remplir le widget, puis la liste défile. */
const ROW = { min: 42, max: 76 };

// Sans taille écrite, la bibliothèque dessine dans un carré : un dessin allongé serait réduit.
const svg = (w: number, h: number, inside: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 8}" height="${h * 8}" viewBox="0 0 ${w} ${h}">${inside}</svg>`;

const diagonal = (id: string, stops: string[]) =>
  `<linearGradient id="${id}" x1="0.1" y1="0" x2="0.9" y2="1">${stops
    .map(
      (tone, i) =>
        `<stop offset="${i / (stops.length - 1)}" stop-color="${tone}"/>`,
    )
    .join("")}</linearGradient>`;

/** Contour de goutte posé en (x, y), un peu différent selon `turn`. */
const blob = (x: number, y: number, r: number, turn: number, paint: string) =>
  `<path transform="translate(${x} ${y}) rotate(${turn})" d="${bodyPath(0, 1.2, r)}" ${paint}/>`;

const check = (x: number, y: number, r: number, tone: string) =>
  `<path d="M${x - r * 0.4} ${y + r * 0.03}l${r * 0.28} ${r * 0.28} ${r * 0.52} -${r * 0.58}" fill="none" stroke="${tone}" stroke-width="${r * 0.2}" stroke-linecap="round" stroke-linejoin="round"/>`;

/**
 * La case d'une ligne, sur toute sa hauteur : deux lignes cochées qui se suivent sont reliées par
 * le fil de l'app (chacune en dessine la moitié), qui passe d'une couleur à l'autre.
 */
function dropCell({
  size,
  height,
  index,
  done,
  tone,
  above,
  below,
  ring,
  bg,
}: {
  size: number;
  height: number;
  index: number;
  done: boolean;
  tone: string;
  above: string | null;
  below: string | null;
  ring: string;
  bg: string;
}) {
  const x = size / 2;
  const y = height / 2;
  const r = size / 2 - 3;
  const line = size * 0.25;
  const thread = (id: string, other: string, edge: number) => {
    // La couleur du dessus descend jusqu'à la goutte du milieu, puis change (un mélange serait gris).
    const middle = edge === 0 ? other : tone;
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y}" x2="0" y2="${edge}"><stop offset="0.5" stop-color="${tone}"/><stop offset="1" stop-color="${middle}"/></linearGradient><rect x="${x - line / 2}" y="${Math.min(y, edge)}" width="${line}" height="${y}" fill="url(#${id})"/><circle cx="${x}" cy="${edge}" r="${line * 0.72}" fill="${middle}"/>`;
  };
  return svg(
    size,
    height,
    [
      above ? thread("a", above, 0) : "",
      below ? thread("b", below, height) : "",
      done
        ? blob(x, y, r, index * 74, `fill="${tone}"`) + check(x, y, r, bg)
        : blob(
            x,
            y,
            r,
            index * 74,
            `fill="none" stroke="${ring}" stroke-width="2.4"`,
          ),
    ].join(""),
  );
}

const micBlob = (tone: string, ink: string) =>
  svg(
    48,
    48,
    `<defs>${diagonal("m", [mix(tone, "#ffffff", 0.45), tone, mix(tone, "#000000", 0.12)])}</defs>${blob(24, 24, 22.5, 20, 'fill="url(#m)"')}<path transform="translate(12.500 12)" d="M12 3.500a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  );

/** Journée finie : chaque chose faite devient une goutte, toutes reliées à la grande. */
function finale(w: number, h: number, tones: string[], scheme: Scheme) {
  const c = PALETTE[scheme];
  const x = w / 2;
  const y = h / 2;
  const R = Math.min(h / 2 - 2, 54);
  const small = Math.max(5, R * 0.24);
  const line = Math.max(4, R * 0.15);
  // De part et d'autre, en commençant à gauche ; quatre au plus.
  const shown = tones.slice(0, 4);
  const side = (left: boolean) =>
    shown.filter((_, i) => (i % 2 === 0) === left);
  const branch = (left: boolean) => {
    const drops = side(left);
    const room = x - R - small - 4;
    const step = Math.min(room / Math.max(1, drops.length), R * 1.15);
    let from = { x, y, tone: c.entityTint as string };
    let threads = "";
    let dots = "";
    drops.forEach((tone, i) => {
      const to = {
        x: x + (left ? -1 : 1) * (R + step * (i + 1) - small * 0.2),
        y: y + (left ? 1 : -1) * (i % 2 === 0 ? 1 : -1) * R * 0.32,
        tone,
      };
      const id = `${left ? "l" : "r"}${i}`;
      const mx = (from.x + to.x) / 2;
      threads += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${from.x}" y1="0" x2="${to.x}" y2="0"><stop offset="${i === 0 ? 0.6 : 0}" stop-color="${from.tone}"/><stop offset="1" stop-color="${tone}"/></linearGradient><path d="M${from.x} ${from.y}C${mx} ${from.y} ${mx} ${to.y} ${to.x} ${to.y}" fill="none" stroke="url(#${id})" stroke-width="${line}"/>`;
      dots += blob(to.x, to.y, small, i * 74, `fill="${tone}"`);
      from = to;
    });
    return threads + dots;
  };
  return svg(
    w,
    h,
    `<defs>${diagonal("f", [c.entityPearl, c.entityTint, c.entityDeep])}</defs>${branch(true)}${branch(false)}${blob(x, y, R, 0, 'fill="url(#f)"')}<g transform="translate(0 ${R * 0.04})" opacity="0.25">${check(x, y, R * 0.8, "#000000")}</g>${check(x, y, R * 0.8, "#ffffff")}`,
  );
}

function Row({
  rows,
  index,
  height,
  scheme,
}: {
  rows: WidgetRow[];
  index: number;
  height: number;
  scheme: Scheme;
}) {
  const c = PALETTE[scheme];
  const t = widgetMessages();
  const row = rows[index];
  const size = Math.round(Math.min(44, height * 0.68));
  const linked = (other?: WidgetRow) =>
    row.done && other?.done ? c[TONE[other.kind]] : null;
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
        height,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <SvgWidget
        svg={dropCell({
          size,
          height,
          index,
          done: row.done,
          tone: c[TONE[row.kind]],
          above: linked(rows[index - 1]),
          below: linked(rows[index + 1]),
          ring: scheme === "dark" ? "#4a4a4a" : "#c4c4c4",
          bg: c.bg,
        })}
        style={{ width: size, height }}
      />
      <FlexWidget style={{ flex: 1, marginLeft: 14 }}>
        <TextWidget
          text={row.title}
          maxLines={height >= 60 ? 2 : 1}
          truncate="END"
          style={{
            fontFamily: TEXT,
            fontSize: height >= 60 ? 17 : 15,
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
  width,
  height,
  list = false,
}: {
  state: WidgetState;
  scheme: Scheme;
  /** Taille du widget posé, en dp. */
  width: number;
  height: number;
  /** Journée finie : montrer quand même la liste (pour décocher). */
  list?: boolean;
}) {
  const c = PALETTE[scheme];
  const t = widgetMessages();
  const rows = state.status === "ready" ? state.rows : [];
  const done = rows.filter((row) => row.done).length;
  const finished = rows.length > 0 && done === rows.length;
  const message =
    state.status === "signedOut"
      ? t.signedOut
      : state.status === "offline"
        ? t.offline
        : rows.length === 0
          ? t.free
          : null;
  const room = Math.max(40, height - PAD * 2 - HEADER);
  const inner = Math.max(120, width - PAD * 2);
  const rowHeight = Math.floor(
    Math.max(ROW.min, Math.min(ROW.max, room / Math.max(1, rows.length))),
  );
  const fits = rowHeight * rows.length <= room;
  // Le mot de la fin passe sous la goutte quand il y a la place, sinon en titre.
  const tall = room >= 120;
  const art = Math.floor(tall ? Math.min(room - 40, 112) : room);
  const items = rows.map((row, index) => (
    <Row
      key={`${row.kind}:${row.id}`}
      rows={rows}
      index={index}
      height={rowHeight}
      scheme={scheme}
    />
  ));
  return (
    <FlexWidget
      style={{
        width: "match_parent",
        height: "match_parent",
        backgroundColor: color(c.bg),
        borderRadius: 28,
        padding: PAD,
      }}
    >
      <FlexWidget
        style={{
          width: "match_parent",
          height: HEADER,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <FlexWidget
          clickAction="OPEN_APP"
          accessibilityLabel={t.open}
          style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
        >
          <SvgWidget svg={LOGO} style={{ width: 34, height: 34 }} />
          <TextWidget
            text={finished && (list || !tall) ? t.allDone : t.today}
            maxLines={1}
            style={{
              fontFamily: TITLE,
              fontSize: 20,
              color: color(c.fg),
              marginLeft: 12,
            }}
          />
          <TextWidget
            text={rows.length > 0 ? `${done}/${rows.length}` : ""}
            style={{
              fontFamily: TEXT,
              fontSize: 14,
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
            style={{ width: 48, height: 48 }}
          >
            <SvgWidget
              svg={micBlob(c.accent, c.onAccent)}
              style={{ width: 48, height: 48 }}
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
            style={{ fontFamily: TEXT, fontSize: 16, color: color(c.soft) }}
          />
        </FlexWidget>
      ) : finished && !list ? (
        <FlexWidget
          clickAction="list"
          clickActionData={{ rows }}
          accessibilityLabel={`${t.allDone}. ${t.seeList}`}
          style={{
            width: "match_parent",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <SvgWidget
            svg={finale(
              inner,
              art,
              rows.map((row) => c[TONE[row.kind]]),
              scheme,
            )}
            style={{ width: inner, height: art }}
          />
          {tall ? (
            <TextWidget
              text={t.allDone}
              maxLines={1}
              style={{
                fontFamily: TITLE,
                fontSize: 22,
                color: color(c.fg),
                marginTop: 8,
              }}
            />
          ) : null}
        </FlexWidget>
      ) : (
        <FlexWidget
          style={{
            width: "match_parent",
            flex: 1,
            justifyContent: "center",
          }}
        >
          {fits ? items : <ListWidget>{items}</ListWidget>}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

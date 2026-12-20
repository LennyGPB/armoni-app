// Dessine le logo en SVG : node scripts/logo-assets.mjs <dossier>
// Ensuite, chaque SVG est converti en PNG (navigateur sans fenêtre) vers assets/images.
import { mkdirSync, writeFileSync } from "node:fs";

import {
  bodyPath,
  GLOW,
  MARK,
  markPath,
  RIMS,
  SMALL_RIMS,
  STOPS,
} from "../src/ui/logo-shape.ts";

/** `box` : côté de l'image ; `r` : rayon du logo. */
export function logo({
  box,
  r,
  time = 0,
  energy = 1,
  small = false,
  background,
  mono,
}) {
  const body = bodyPath(time, energy, r);
  const inner = mono
    ? `<path fill-rule="evenodd" fill="${mono}" d="${body}${markPath(time, energy, r, small)}"/>`
    : `<path d="${body}" fill="url(#g)"/>` +
      (small ? SMALL_RIMS : RIMS)
        .map(
          (rim) =>
            `<path d="${bodyPath(time, energy, r * (1 - rim.width / 2))}" fill="none" stroke="${rim.color}" stroke-opacity="${rim.opacity}" stroke-width="${rim.width * r}"/>`,
        )
        .join("") +
      `<path d="${markPath(time, energy, r, small)}" fill="${MARK}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${box}" height="${box}" viewBox="${-box / 2} ${-box / 2} ${box} ${box}"><defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${GLOW.cx * r}" cy="${GLOW.cy * r}" r="${GLOW.r * r}">${STOPS.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</radialGradient></defs>${background ? `<rect x="${-box / 2}" y="${-box / 2}" width="${box}" height="${box}" fill="${background}"/>` : ""}${inner}</svg>`;
}

const out = process.argv[2];
if (out) {
  mkdirSync(out, { recursive: true });
  const files = {
    // Icône de l'app : le logo sur noir.
    icon: { box: 1024, r: 350, background: "#000000" },
    // Android : seul le disque central (66 %) est toujours visible.
    "android-icon-foreground": { box: 1024, r: 265 },
    "android-icon-monochrome": { box: 1024, r: 265, mono: "#ffffff" },
    "android-icon-background": { box: 1024, r: 0.001, background: "#000000" },
    // Splash natif : image de 160 points, goutte de 128 (comme `BODY` de splash.tsx).
    "splash-dark": { box: 960, r: 357.1 },
    "splash-light": { box: 960, r: 357.1 },
    favicon: { box: 96, r: 45, small: true },
    "notification-icon": { box: 96, r: 42, small: true, mono: "#ffffff" },
  };
  for (const [name, options] of Object.entries(files))
    writeFileSync(`${out}/${name}.svg`, logo(options));
}

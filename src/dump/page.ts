/**
 * Ce qu'on sait d'une page partagée, lu par le téléphone : titre, description, et la recette si la
 * page en décrit une (schema.org). L'API, elle, n'ouvre jamais d'adresse.
 */
export type SharedLink = { url: string; title?: string; text?: string };

const TIMEOUT = 7_000;
const MAX_HTML = 1_500_000;
const MAX_TEXT = 6_000;

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  eacute: "é",
  egrave: "è",
  agrave: "à",
  ccedil: "ç",
  ecirc: "ê",
  rsquo: "’",
};
const decode = (text: string) =>
  text.replace(/&(#x?[\da-f]+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? whole;
    const n = /^#x/i.test(code)
      ? parseInt(code.slice(2), 16)
      : Number(code.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  });
const clean = (text: string) =>
  decode(text.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

function meta(html: string, ...names: string[]): string {
  const tags = html.match(/<meta\s[^>]*>/gi) ?? [];
  const read = (tag: string, attribute: string) =>
    new RegExp(`\\s${attribute}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(
      tag,
    );
  for (const name of names)
    for (const tag of tags) {
      const key = read(tag, "property") ?? read(tag, "name");
      const value = read(tag, "content");
      if (key && value && (key[1] ?? key[2]).toLowerCase() === name) {
        const text = clean(value[1] ?? value[2] ?? "");
        if (text) return text;
      }
    }
  return "";
}

type Json = Record<string, unknown>;
const list = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : value === undefined ? [] : [value];

/** Textes d'une recette : chaînes, étapes (HowToStep) et groupes d'étapes (HowToSection). */
function lines(value: unknown): string[] {
  return list(value).flatMap((item) => {
    if (typeof item === "string") return [clean(item)];
    if (typeof item !== "object" || item === null) return [];
    const { text, name, itemListElement } = item as Json;
    if (itemListElement) return lines(itemListElement);
    return typeof text === "string" || typeof name === "string"
      ? [clean(String(text ?? name))]
      : [];
  });
}

function findRecipe(value: unknown, depth = 0): Json | null {
  if (depth > 5 || typeof value !== "object" || value === null) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipe(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const node = value as Json;
  if (list(node["@type"]).includes("Recipe")) return node;
  return (
    findRecipe(node["@graph"], depth + 1) ??
    findRecipe(node.mainEntity, depth + 1)
  );
}

function recipeText(html: string): string {
  const scripts = html.matchAll(
    /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const [, json] of scripts) {
    let recipe: Json | null = null;
    try {
      recipe = findRecipe(JSON.parse(json));
    } catch {
      // Bloc mal formé : au suivant.
    }
    if (!recipe) continue;
    return [
      `Recipe: ${lines(recipe.name)[0] ?? ""}`,
      `Servings: ${list(recipe.recipeYield).map(String).join(", ") || "?"}`,
      `Total time: ${String(recipe.totalTime ?? recipe.cookTime ?? "?")}`,
      `Ingredients:\n${lines(recipe.recipeIngredient).join("\n")}`,
      `Steps:\n${lines(recipe.recipeInstructions).join("\n")}`,
    ].join("\n");
  }
  return "";
}

export function readPage(html: string): { title: string; text: string } {
  const title =
    meta(html, "og:title", "twitter:title") ||
    clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "");
  const description = meta(
    html,
    "og:description",
    "twitter:description",
    "description",
  );
  const recipe = recipeText(html);
  const body = recipe
    ? ""
    : clean(
        (/<body[\s\S]*/i.exec(html)?.[0] ?? "").replace(
          /<(script|style|noscript|svg|nav|header|footer)\b[\s\S]*?<\/\1>/gi,
          " ",
        ),
      ).slice(0, 2_500);
  return {
    title: title.slice(0, 300),
    text: [description, recipe, body]
      .filter(Boolean)
      .join("\n")
      .slice(0, MAX_TEXT),
  };
}

/** TikTok : la légende de la vidéo n'est que dans les données de la page. */
function readTikTok(html: string): { title: string; text: string } {
  const value = (key: string) => {
    const found = new RegExp(`"${key}":("(?:[^"\\\\]|\\\\.)+")`).exec(html);
    return found ? clean(JSON.parse(found[1]) as string) : "";
  };
  const caption = value("desc").slice(0, 3_000);
  const author = value("nickname");
  return {
    title: caption.slice(0, 300),
    text: [caption, author && `TikTok video by ${author}`]
      .filter(Boolean)
      .join("\n"),
  };
}

const onHost = (url: string, hosts: RegExp) =>
  hosts.test(/^https?:\/\/([^/?#]+)/i.exec(url)?.[1].toLowerCase() ?? "");

async function load(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: "omit",
      headers: { Accept: "text/html,application/json" },
    });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !/html|json/i.test(type)) throw new Error("page");
    return (await response.text()).slice(0, MAX_HTML);
  } finally {
    clearTimeout(timer);
  }
}

/** Page injoignable ou fermée : il reste l'adresse et ce que l'autre app a écrit avec. */
async function describe(url: string): Promise<{ title: string; text: string }> {
  try {
    if (onHost(url, /(^|\.)tiktok\.com$/)) return readTikTok(await load(url));
    if (!onHost(url, /(^|\.)(youtube\.com|youtu\.be)$/))
      return readPage(await load(url));
    // YouTube : sans navigateur, la page est vide ; son service public d'aperçu donne le titre.
    const data = JSON.parse(
      await load(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
      ),
    ) as Json;
    return {
      title: String(data.title ?? "").slice(0, 300),
      text: data.author_name ? `By ${String(data.author_name)}` : "",
    };
  } catch {
    return { title: "", text: "" };
  }
}

const URL_IN_TEXT = /https?:\/\/[^\s<>"]+/i;

/** Texte reçu d'une autre app → le lien et ce qu'on en sait ; null s'il n'y a pas de lien. */
export async function readLink(shared: string): Promise<SharedLink | null> {
  const url = URL_IN_TEXT.exec(shared)?.[0].replace(/[).,;!?]+$/, "");
  if (!url || url.length > 2000) return null;
  const around = shared.replace(url, " ").replace(/\s+/g, " ").trim();
  const page = await describe(url);
  return {
    url,
    title: page.title || around.slice(0, 300) || undefined,
    text:
      [around, page.text].filter(Boolean).join("\n").slice(0, MAX_TEXT) ||
      undefined,
  };
}

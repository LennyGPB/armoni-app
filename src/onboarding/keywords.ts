const MAX_WORDS = 4;

/** Article en tête, retiré des badges (« un meilleur investisseur » → « Meilleur investisseur »). */
const ARTICLE = /^(?:une?|des|les?|la|an?|the)\s+|^l['’]/i;

/** Mots clés du portrait (**entre astérisques**), les plus courts d'abord, sans doublon. */
export function keywords(summary: string): string[] {
  const found = [...summary.matchAll(/\*\*(.+?)\*\*/g)].map(([, text]) => {
    const clean = text
      .trim()
      .replace(/[.,;:!?]+$/, "")
      .replace(ARTICLE, "");
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  });
  return [...new Set(found)]
    .sort((a, b) => a.length - b.length)
    .slice(0, MAX_WORDS);
}

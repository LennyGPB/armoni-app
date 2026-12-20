/**
 * Texte passé d'un écran à l'autre pour être envoyé tout de suite à l'IA. Un lien externe
 * (`armoni://…?text=`) n'a pas ce laissez-passer : son texte est seulement prérempli.
 */
let trusted: string | null = null;

export function handOff(text: string) {
  trusted = text;
  return text;
}

/** Vrai une seule fois, si le texte vient bien de l'app. */
export function takeHandOff(text: string | undefined) {
  const ok = text !== undefined && trusted === text;
  trusted = null;
  return ok;
}

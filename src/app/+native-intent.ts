let count = 0;

/**
 * Partage reçu d'une autre app : le système ouvre `armoni://expo-sharing`, on l'envoie vers la note.
 * Le numéro rouvre une feuille neuve à chaque partage. Les autres liens passent tels quels.
 */
export function redirectSystemPath({ path }: { path: string }) {
  return /^([a-z+-]+:\/\/)?\/?expo-sharing\b/i.test(path)
    ? `/dump?shared=${++count}`
    : path;
}

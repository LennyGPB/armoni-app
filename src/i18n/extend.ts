const isGroup = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Ajoute aux textes repris de fluid-web ceux écrits pour l'app (`life-messages.ts`). */
export function extend<A, B>(base: A, extra: B): A & B {
  const out: Record<string, unknown> = { ...(base as object) };
  for (const [key, value] of Object.entries(extra as object))
    out[key] =
      isGroup(value) && isGroup(out[key]) ? extend(out[key], value) : value;
  return out as A & B;
}

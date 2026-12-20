import { useState } from "react";

import { deviceLocale } from "@/i18n";

import { BareInput } from "./chips";

/** Ordre de saisie : jour / mois / année (mois en premier en anglais). */
const monthFirst = () => deviceLocale === "en";

const toText = (day: string | null) => {
  if (!day) return "";
  const [y, m, d] = day.split("-");
  return (monthFirst() ? [m, d, y] : [d, m, y]).join("/");
};

/** « 14062019 » → « 14/06/2019 ». */
const mask = (digits: string) =>
  [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)]
    .filter(Boolean)
    .join("/");

function toDay(digits: string): string | null {
  if (digits.length !== 8) return null;
  const [a, b, y] = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)];
  const [m, d] = monthFirst() ? [a, b] : [b, a];
  const day = `${y}-${m}-${d}`;
  const date = new Date(`${day}T12:00:00Z`);
  // Le 31 février n'existe pas : la date lue doit être celle tapée.
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === day &&
    Number(y) >= 1900
    ? day
    : null;
}

/**
 * Une date ancienne (naissance, rencontre) : on la tape, les barres se mettent toutes seules.
 * Pour un jour proche, plutôt `RangeCalendar single`.
 */
export function DateInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  /** `null` : vide. `undefined` : pas encore une vraie date. */
  onChange: (day: string | null | undefined) => void;
}) {
  const [text, setText] = useState(() => toText(value));
  return (
    <BareInput
      accessibilityLabel={label}
      placeholder={monthFirst() ? "MM/DD/YYYY" : "JJ/MM/AAAA"}
      keyboardType="number-pad"
      maxLength={10}
      value={text}
      onChangeText={(raw) => {
        const digits = raw.replace(/\D/g, "").slice(0, 8);
        setText(mask(digits));
        onChange(digits ? (toDay(digits) ?? undefined) : null);
      }}
    />
  );
}

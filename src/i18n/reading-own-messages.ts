import { deviceLocale } from "./index";

/** Textes de Lecture écrits pour l'app (pas repris de fluid-web). */
const READING_OWN_MESSAGES = {
  fr: {
    toStart: "À commencer",
    log: "Noter ma lecture",
    start: "Commencer à lire",
    again: "Relire",
    week: "Ta semaine",
    days: "{count, plural, =0 {Pas encore lu} one {# jour} other {# jours}}",
    dayRead: "{day} : lu",
    dayNone: "{day} : pas de lecture",
    note: "Garder une phrase",
    addNote: "Garder une phrase ou une idée",
    notePage: "Page (facultatif)",
    where: "Tu en es où ?",
    ofPages: "page sur {count}",
    page: "page",
    unknown: "J'ai lu, sans ma page",
    less: "Une page de moins",
    more: "Une page de plus",
    plus: "+{count}",
    edit: "Modifier ma page",
  },
  en: {
    toStart: "Up next",
    log: "Log my reading",
    start: "Start reading",
    again: "Read again",
    week: "Your week",
    days: "{count, plural, =0 {Not yet} one {# day} other {# days}}",
    dayRead: "{day}: read",
    dayNone: "{day}: no reading",
    note: "Keep a line",
    addNote: "Keep a line or a thought",
    notePage: "Page (optional)",
    where: "Where are you now?",
    ofPages: "page of {count}",
    page: "page",
    unknown: "I read, no page",
    less: "One page less",
    more: "One page more",
    plus: "+{count}",
    edit: "Change my page",
  },
};

export function useReadingOwnT() {
  return READING_OWN_MESSAGES[deviceLocale];
}

import { deviceLocale } from "./index";

/** Proposition du jour entre deux modules (carte de l'accueil). Format ICU. */
const LINK_MESSAGES = {
  fr: {
    SLEEP: {
      title: "Petite nuit",
      body: "Ta séance en {to} min au lieu de {from} ?",
      yes: "Oui, plus court",
    },
    OUTING: {
      title: "Vous sortez ce soir",
      body: "Je retire « {meal} » du menu ?",
      yes: "Oui, retire",
    },
    TRIP: {
      title: "{title}",
      body: "Je mets tes habitudes en pause jusqu'au {date} ?",
      yes: "Oui, en pause",
    },
    GIFT: {
      title: "{title}, {days, plural, =1 {c'est demain} other {dans # jours}}",
      body: "Je te note de trouver un cadeau ?",
      bodyGift: "Je te note le cadeau : {gift} ?",
      yes: "Oui, note-le",
    },
    no: "Non merci",
    error: "Ça n'a pas marché. Réessaie.",
  },
  en: {
    SLEEP: {
      title: "Short night",
      body: "Your workout in {to} min instead of {from}?",
      yes: "Yes, shorter",
    },
    OUTING: {
      title: "You're going out tonight",
      body: "Shall I take “{meal}” off the menu?",
      yes: "Yes, remove it",
    },
    TRIP: {
      title: "{title}",
      body: "Shall I pause your habits until {date}?",
      yes: "Yes, pause them",
    },
    GIFT: {
      title: "{title}, {days, plural, =1 {it's tomorrow} other {in # days}}",
      body: "Shall I note to find a gift?",
      bodyGift: "Shall I note the gift: {gift}?",
      yes: "Yes, note it",
    },
    no: "No thanks",
    error: "That didn't work. Try again.",
  },
};

export const linkMessages = () => LINK_MESSAGES[deviceLocale];

import { deviceLocale } from "./index";

/** Courses et repas partagés entre deux comptes (page Couple, liste de courses). Format ICU. */
const SHARE_MESSAGES = {
  fr: {
    title: "Courses et repas à deux",
    body: "La même liste et les mêmes repas, sur vos deux téléphones.",
    invite: "Inviter",
    haveCode: "J'ai un code",
    waiting: "Ton code attend une réponse.",
    show: "Voir le code",
    cancel: "Annuler l'invitation",
    with: "Partagés avec {name}",
    withSomeone: "Partagés à deux",
    openList: "Voir la liste",
    stop: "Arrêter le partage",
    stopConfirm: "Sûr ? Chacun garde une copie",
    code: "Ton code",
    codeBody:
      "À saisir dans Armoni, module Couple. Il sert une fois, pendant 48 h.",
    send: "Envoyer le code",
    message:
      "On partage nos courses et nos repas sur Armoni ? Dans le module Couple, touche « J'ai un code » : {code}",
    enter: "Le code reçu",
    check: "Continuer",
    unknown: "Ce code ne marche pas. Vérifie-le, ou demandes-en un nouveau.",
    joinTitle: "Partager avec {name} ?",
    joinSomeone: "Rejoindre ce partage ?",
    joinBody:
      "Vos listes de courses n'en font plus qu'une. Pour les repas, Armoni tiendra compte de ce que chacun évite.",
    private: "Le reste (cadeaux, dates, envies) reste à toi.",
    join: "Partager",
    list: "Partagée avec {name}",
    listSomeone: "Partagée à deux",
    error: "Ça n'a pas marché. Réessaie.",
  },
  en: {
    title: "Groceries and meals together",
    body: "The same list and the same meals, on both your phones.",
    invite: "Invite",
    haveCode: "I have a code",
    waiting: "Your code is waiting for an answer.",
    show: "See the code",
    cancel: "Cancel the invitation",
    with: "Shared with {name}",
    withSomeone: "Shared by the two of you",
    openList: "See the list",
    stop: "Stop sharing",
    stopConfirm: "Sure? You each keep a copy",
    code: "Your code",
    codeBody:
      "To enter in Armoni, in the Couple module. It works once, for 48 hours.",
    send: "Send the code",
    message:
      "Shall we share our groceries and meals on Armoni? In the Couple module, tap “I have a code”: {code}",
    enter: "The code you got",
    check: "Continue",
    unknown: "This code doesn't work. Check it, or ask for a new one.",
    joinTitle: "Share with {name}?",
    joinSomeone: "Join this shared list?",
    joinBody:
      "Your shopping lists become one. For meals, Armoni will respect what each of you avoids.",
    private: "The rest (gifts, dates, wishes) stays yours.",
    join: "Share",
    list: "Shared with {name}",
    listSomeone: "Shared by the two of you",
    error: "That didn't work. Try again.",
  },
};

export const shareMessages = () => SHARE_MESSAGES[deviceLocale];

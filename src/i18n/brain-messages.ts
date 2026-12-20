/** Textes repris de fluid-web (messages/*.json : brain=brain, dumps=dumps). Format ICU. Généré : ne pas modifier à la main (sauf la fin : textes ajoutés par `extend`). */
import { extend } from "./extend";
import { deviceLocale } from "./index";
import { LIFE_MESSAGES } from "./life-messages";

export const BRAIN_MESSAGES = {
  "fr": {
    "brain": {
      "title": "Mon cerveau",
      "description": "Tout ce que tu as confié à Armoni, rangé et retrouvable.",
      "history": "Historique des dumps",
      "askTitle": "Demande à ton cerveau",
      "placeholder": "Pose ta question…",
      "inputLabel": "Ta question",
      "send": "Envoyer",
      "stop": "Arrêter",
      "newChat": "Nouvelle conversation",
      "conversations": "Conversations",
      "messages": "{count, plural, =1 {# message} other {# messages}}",
      "back": "Retour à Mon cerveau",
      "rename": "Renommer",
      "renameLabel": "Nom de la conversation",
      "save": "Enregistrer",
      "cancel": "Annuler",
      "delete": "Supprimer",
      "deleteConfirm": "Supprimer cette conversation ?",
      "deleteConfirmYes": "Oui, supprimer",
      "options": "Options de la conversation",
      "you": "Toi",
      "fluid": "Armoni",
      "sources": "Sources",
      "thinking": "Je cherche dans tes données…",
      "actionReady": "Prêt à valider",
      "actionOpen": "Voir et valider",
      "actionHint": "Rien ne change tant que tu n'as pas validé.",
      "quotaLeft": "{count, plural, =0 {Plus de question aujourd'hui} =1 {Encore # question aujourd'hui} other {Encore # questions aujourd'hui}}",
      "status": {
        "search": "Je fouille dans tes notes…",
        "expenses": "Je calcule tes dépenses…",
        "budget_status": "Je regarde tes enveloppes…",
        "activity": "Je compte tes activités…",
        "habits": "Je regarde tes habitudes…",
        "day_plan": "Je regarde ton programme…",
        "reading": "Je regarde tes lectures…",
        "trips": "Je regarde tes voyages…",
        "progress": "Je regarde ta progression…",
        "patterns": "Je cherche des tendances…",
        "correlate": "Je compare tes journées…",
        "propose_actions": "Je prépare l'action…"
      },
      "errors": {
        "quota": "Tu as posé toutes tes questions du jour. On reprend demain !",
        "network": "Connexion perdue. Réessaie dans un instant.",
        "overloaded": "Je suis un peu débordé. Réessaie dans un instant.",
        "generic": "Je n'ai pas pu répondre. Réessaie.",
        "notFound": "Cette conversation n'existe plus."
      },
      "retry": "Réessayer",
      "kinds": {
        "dump": "Dump",
        "note": "Note",
        "quote": "Citation",
        "thought": "Pensée",
        "task": "Tâche",
        "expense": "Dépense",
        "meal": "Repas",
        "workout": "Séance",
        "habit": "Habitude",
        "trip": "Voyage",
        "tripMoment": "Moment de voyage",
        "booking": "Réservation",
        "brief": "Brief",
        "checkin": "Bilan du soir",
        "book": "Livre",
        "reading": "Lecture"
      },
      "suggestions": {
        "title": "Pour commencer",
        "budgetWeek": "Mon budget cette semaine",
        "spentRestaurants": "Mes restos ce mois-ci",
        "workoutsMonth": "Mes séances ce mois-ci",
        "tonight": "Je mange quoi ce soir ?",
        "thirtyMinutes": "J'ai 30 min, je fais quoi ?",
        "recentNotes": "Mes notes de la semaine",
        "whatToRead": "Je lis quoi ensuite ?",
        "whenRead": "Quand je lis le plus ?",
        "habitStreak": "Où j'en suis : {habit}",
        "nextBook": "Après « {book} » ?",
        "tripPrep": "Reste à préparer : {trip}"
      },
      "conversationsAll": "Tout voir",
      "conversationsLess": "Réduire",
      "memoryTitle": "Ce que tu m'as confié",
      "memoryEmpty": "Rien pour l'instant. Dis-moi tout, je range.",
      "memoryOpen": "Voir l'historique",
      "searchResults": "Dans tes données",
      "searchNone": "Rien trouvé. Envoie pour demander à Armoni.",
      "searchAsk": "Envoie pour une vraie réponse",
      "memoryCounts": {
        "dumps": "{count, plural, one {# dump} other {# dumps}}",
        "notes": "{count, plural, one {# note} other {# notes}}",
        "quotes": "{count, plural, one {# citation} other {# citations}}"
      }
    },
    "dumps": {
      "title": "Historique",
      "description": "Tout ce que tu as confié à Armoni, et ce qui a été rangé.",
      "empty": "Aucun dump pour l'instant. Appuie sur le bouton central pour commencer.",
      "status": {
        "PENDING": "En attente",
        "CONFIRMED": "Rangé",
        "CANCELLED": "Annulé",
        "FAILED": "Échec"
      },
      "items": "{count, plural, =0 {Aucun élément créé} one {# élément créé} other {# éléments créés}}",
      "proposed": "{count, plural, =0 {Aucune action proposée} one {# action proposée} other {# actions proposées}}"
    }
  },
  "en": {
    "brain": {
      "title": "My brain",
      "description": "Everything you gave Armoni, organized and easy to find.",
      "history": "Dump history",
      "askTitle": "Ask your brain",
      "placeholder": "Ask a question…",
      "inputLabel": "Your question",
      "send": "Send",
      "stop": "Stop",
      "newChat": "New conversation",
      "conversations": "Conversations",
      "messages": "{count, plural, =1 {# message} other {# messages}}",
      "back": "Back to My brain",
      "rename": "Rename",
      "renameLabel": "Conversation name",
      "save": "Save",
      "cancel": "Cancel",
      "delete": "Delete",
      "deleteConfirm": "Delete this conversation?",
      "deleteConfirmYes": "Yes, delete",
      "options": "Conversation options",
      "you": "You",
      "fluid": "Armoni",
      "sources": "Sources",
      "thinking": "Looking through your data…",
      "actionReady": "Ready to review",
      "actionOpen": "Review and confirm",
      "actionHint": "Nothing changes until you confirm.",
      "quotaLeft": "{count, plural, =0 {No questions left today} =1 {# question left today} other {# questions left today}}",
      "status": {
        "search": "Searching your notes…",
        "expenses": "Adding up your spending…",
        "budget_status": "Checking your envelopes…",
        "activity": "Counting your activities…",
        "habits": "Checking your habits…",
        "day_plan": "Checking your schedule…",
        "reading": "Checking your reading…",
        "trips": "Checking your trips…",
        "progress": "Checking your progress…",
        "patterns": "Looking for trends…",
        "correlate": "Comparing your days…",
        "propose_actions": "Preparing the action…"
      },
      "errors": {
        "quota": "You've asked all your questions for today. See you tomorrow!",
        "network": "Connection lost. Try again in a moment.",
        "overloaded": "I'm a bit busy. Try again in a moment.",
        "generic": "I couldn't answer. Try again.",
        "notFound": "This conversation no longer exists."
      },
      "retry": "Try again",
      "kinds": {
        "dump": "Dump",
        "note": "Note",
        "quote": "Quote",
        "thought": "Thought",
        "task": "Task",
        "expense": "Expense",
        "meal": "Meal",
        "workout": "Workout",
        "habit": "Habit",
        "trip": "Trip",
        "tripMoment": "Trip moment",
        "booking": "Booking",
        "brief": "Brief",
        "checkin": "Evening check-in",
        "book": "Book",
        "reading": "Reading"
      },
      "suggestions": {
        "title": "To get started",
        "budgetWeek": "My budget this week",
        "spentRestaurants": "Restaurants this month",
        "workoutsMonth": "Workouts this month",
        "tonight": "What's for dinner?",
        "thirtyMinutes": "30 min free, what now?",
        "recentNotes": "My notes this week",
        "whatToRead": "What to read next?",
        "whenRead": "When do I read most?",
        "habitStreak": "How's {habit} going?",
        "nextBook": "After “{book}”?",
        "tripPrep": "Left to prep: {trip}"
      },
      "conversationsAll": "See all",
      "conversationsLess": "Show less",
      "memoryTitle": "What you've told me",
      "memoryEmpty": "Nothing yet. Tell me anything, I'll sort it.",
      "memoryOpen": "See history",
      "searchResults": "In your data",
      "searchNone": "Nothing found. Send to ask Armoni.",
      "searchAsk": "Send for a real answer",
      "memoryCounts": {
        "dumps": "{count, plural, one {# dump} other {# dumps}}",
        "notes": "{count, plural, one {# note} other {# notes}}",
        "quotes": "{count, plural, one {# quote} other {# quotes}}"
      }
    },
    "dumps": {
      "title": "History",
      "description": "Everything you told Armoni, and what got sorted.",
      "empty": "No dumps yet. Tap the center button to start.",
      "status": {
        "PENDING": "Pending",
        "CONFIRMED": "Sorted",
        "CANCELLED": "Cancelled",
        "FAILED": "Failed"
      },
      "items": "{count, plural, =0 {No items created} one {# item created} other {# items created}}",
      "proposed": "{count, plural, =0 {No actions proposed} one {# action proposed} other {# actions proposed}}"
    }
  }
};

const TEXTS = {
  fr: extend(BRAIN_MESSAGES.fr, {
    brain: { kinds: LIFE_MESSAGES.fr.kinds },
  }),
  en: extend(BRAIN_MESSAGES.en, {
    brain: { kinds: LIFE_MESSAGES.en.kinds },
  }),
};
export type BrainMessages = (typeof TEXTS)["fr"];

export function useBrainT(): BrainMessages {
  return TEXTS[deviceLocale] as BrainMessages;
}

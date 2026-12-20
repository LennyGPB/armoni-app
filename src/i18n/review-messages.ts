/** Textes repris de fluid-web (messages/*.json : review=review, metric=progress.quests.metric, categories=dump.categories). Format ICU. Généré : ne pas modifier à la main (sauf la fin : textes ajoutés par `extend`). */
import { extend } from "./extend";
import { deviceLocale } from "./index";
import { LIFE_MESSAGES } from "./life-messages";

export const REVIEW_MESSAGES = {
  "fr": {
    "review": {
      "card": {
        "title": "Ta revue de la semaine est prête",
        "body": "Quelques minutes pour regarder ta semaine et choisir la suivante.",
        "open": "Commencer",
        "skip": "Passer cette semaine"
      },
      "title": "Revue de la semaine",
      "weekRange": "Du {from} au {to}",
      "notAvailable": "La revue s'ouvre le dimanche soir, à l'heure de ton bilan du soir, et reste ouverte tout le lundi.",
      "historyLink": "Revues passées",
      "back": "Retour",
      "next": "Continuer",
      "finish": "Terminer la revue",
      "skip": "Passer la revue",
      "skipConfirm": "Passer cette revue ? Elle restera dans ton historique.",
      "skipYes": "Oui, passer",
      "cancel": "Annuler",
      "stepOf": "Étape {current} sur {total}",
      "error": "Ça n'a pas marché. Réessaie.",
      "steps": {
        "brief": "Ta semaine en bref",
        "figures": "Tes chiffres",
        "progress": "Ta progression",
        "lingering": "Ce qui traîne",
        "observations": "Ce que je remarque",
        "next": "La semaine prochaine"
      },
      "brief": {
        "fallback": "Voici ta semaine, en chiffres. Prends ce qui t'aide, laisse le reste.",
        "quiet": "Semaine calme : peu de choses notées. Ça arrive, et c'est très bien comme ça."
      },
      "figures": {
        "spent": "Dépenses",
        "workouts": "Séances de sport",
        "workoutMinutes": "Minutes de sport",
        "readingDays": "Jours de lecture",
        "pages": "Pages lues",
        "habitRate": "Habitudes tenues",
        "mealsCooked": "Repas cuisinés",
        "tasksDone": "Tâches faites",
        "checkins": "Bilans du soir",
        "previous": "Semaine d'avant : {value}",
        "same": "Comme la semaine d'avant",
        "up": "Plus que la semaine d'avant",
        "down": "Moins que la semaine d'avant",
        "minutes": "{count} min",
        "percent": "{count} %",
        "bestHabit": "« {name} » : {count, plural, one {# fois} other {# fois}} cette semaine",
        "topCategory": "Premier poste de dépense : {category}, {amount}",
        "bookFinished": "Livre terminé : {title}"
      },
      "progress": {
        "xpWeek": "+{xp} XP cette semaine",
        "level": "Niveau {level}",
        "streak": "{count, plural, one {Série de # jour} other {Série de # jours}}",
        "questsDone": "Quêtes réussies",
        "questsFailed": "Pas cette fois",
        "noQuests": "Pas de quête cette semaine.",
        "badges": "Badges gagnés"
      },
      "lingering": {
        "intro": "Pas de pression : garde, replanifie ou laisse tomber.",
        "tasks": "Tâches qui traînent",
        "overdue": "{days, plural, one {En retard d'# jour} other {En retard de # jours}}",
        "postponed": "{count, plural, one {Reportée # fois} other {Reportée # fois}}",
        "keep": "Garder",
        "reschedule": "Replanifier",
        "drop": "Laisser tomber",
        "dayLabel": "Nouveau jour pour « {title} »",
        "confirm": "Valider",
        "kept": "Gardée",
        "rescheduled": "Replanifiée",
        "dropped": "Laissée de côté",
        "habits": "Habitudes à alléger",
        "regularity": "Tenue {percent} % du temps ces 3 dernières semaines",
        "adjust": {
          "frequency": "Passer à {count} fois par semaine",
          "duration": "Passer à {minutes} min",
          "pause": "Faire une pause"
        },
        "apply": "Alléger",
        "keepHabit": "Garder tel quel",
        "applied": "Allégée",
        "habitKept": "Gardée telle quelle",
        "nothing": "Rien ne traîne. Bien joué !"
      },
      "observations": {
        "intro": "Sur les 4 dernières semaines, avec prudence :",
        "readingMoment": "Tu lis surtout {moment} ({percent} % de tes sessions).",
        "moments": {
          "morning": "le matin",
          "afternoon": "l'après-midi",
          "evening": "le soir",
          "night": "la nuit"
        },
        "energyWorkout": "Les jours de sport, ton énergie du soir est en moyenne de {with}/5, contre {without}/5 les autres jours.",
        "weekendSpending": "{percent} % de tes dépenses tombent le week-end.",
        "caution": "Des tendances, pas des certitudes : à toi de voir ce qu'elles t'inspirent."
      },
      "nextWeek": {
        "planned": "Déjà prévu",
        "nothingPlanned": "Rien de prévu pour l'instant : la page est blanche.",
        "trip": "Départ : {title}, {date}",
        "modules": "À valider",
        "mealPlan": "Menu de la semaine",
        "mealReady": "Prêt",
        "mealTodo": "À préparer",
        "sport": "Programme sport",
        "sessions": "{count, plural, =0 {Aucune séance prévue} one {# séance prévue} other {# séances prévues}}",
        "budget": "Enveloppe de la semaine",
        "noEnvelope": "Pas d'enveloppe",
        "check": "Vérifier"
      },
      "intentions": {
        "title": "Tes intentions",
        "hint": "Choisis 1 ou 2 intentions : elles deviennent des quêtes de la semaine.",
        "proposed": "Mes idées pour toi",
        "custom": "Écrire la mienne",
        "customLabel": "Ton intention",
        "customPlaceholder": "Ex. : Lire avant de dormir",
        "measure": "Comment on la mesure ?",
        "target": "Objectif",
        "less": "Moins",
        "more": "Plus",
        "add": "Ajouter",
        "remove": "Retirer « {title} »",
        "count": "{count}/2 choisies",
        "full": "2 intentions maximum.",
        "none": "Aucune idée pour l'instant : écris la tienne."
      },
      "end": {
        "title": "Revue terminée",
        "body": "Ta semaine est posée. Belle façon de commencer la suivante.",
        "intentions": "{count, plural, one {# intention ajoutée à tes quêtes} other {# intentions ajoutées à tes quêtes}}",
        "home": "Retour à l'accueil",
        "quests": "Voir mes quêtes"
      },
      "history": {
        "title": "Revues passées",
        "empty": "Tes revues apparaîtront ici, chaque dimanche soir.",
        "status": {
          "DONE": "Faite",
          "SKIPPED": "Passée",
          "PENDING": "Pas faite"
        },
        "week": "Semaine du {date}",
        "intentions": "Intentions choisies",
        "noIntentions": "Pas d'intention choisie.",
        "tasks": "Tâches triées"
      }
    },
    "metric": {
      "READING_DAYS": "{target, plural, one {Lire # jour} other {Lire # jours différents}}",
      "WORKOUTS": "{target, plural, one {# séance de sport} other {# séances de sport}}",
      "HABIT_CHECKS": "{target, plural, one {# habitude cochée} other {# habitudes cochées}}",
      "MEALS_COOKED": "{target, plural, one {# repas du planning cuisiné} other {# repas du planning cuisinés}}",
      "TASKS_DONE": "{target, plural, one {# tâche faite} other {# tâches faites}}",
      "CHECKINS": "{target, plural, one {# check-in du soir} other {# check-ins du soir}}",
      "ACTIVE_DAYS": "{target, plural, one {# jour actif} other {# jours actifs}}",
      "NO_SPEND_WEEKEND": "Zéro dépense ce week-end"
    },
    "categories": {
      "groceries": "Courses",
      "food": "Restos et cafés",
      "leisure": "Sorties",
      "transport": "Transport",
      "housing": "Logement",
      "subscriptions": "Abonnements",
      "shopping": "Shopping",
      "health": "Santé",
      "travel": "Voyage",
      "gifts": "Cadeaux",
      "other": "Autre"
    }
  },
  "en": {
    "review": {
      "card": {
        "title": "Your weekly review is ready",
        "body": "A few minutes to look back on your week and shape the next one.",
        "open": "Start",
        "skip": "Skip this week"
      },
      "title": "Weekly review",
      "weekRange": "{from} to {to}",
      "notAvailable": "The review opens on Sunday evening, at your check-in time, and stays open all Monday.",
      "historyLink": "Past reviews",
      "back": "Back",
      "next": "Continue",
      "finish": "Finish the review",
      "skip": "Skip the review",
      "skipConfirm": "Skip this review? It will stay in your history.",
      "skipYes": "Yes, skip",
      "cancel": "Cancel",
      "stepOf": "Step {current} of {total}",
      "error": "That didn't work. Try again.",
      "steps": {
        "brief": "Your week in brief",
        "figures": "Your numbers",
        "progress": "Your progress",
        "lingering": "What's lingering",
        "observations": "What I notice",
        "next": "Next week"
      },
      "brief": {
        "fallback": "Here is your week, in numbers. Take what helps, leave the rest.",
        "quiet": "A quiet week: not much logged. That happens, and that's fine."
      },
      "figures": {
        "spent": "Spending",
        "workouts": "Workouts",
        "workoutMinutes": "Workout minutes",
        "readingDays": "Reading days",
        "pages": "Pages read",
        "habitRate": "Habits kept",
        "mealsCooked": "Meals cooked",
        "tasksDone": "Tasks done",
        "checkins": "Evening check-ins",
        "previous": "Week before: {value}",
        "same": "Same as the week before",
        "up": "More than the week before",
        "down": "Less than the week before",
        "minutes": "{count} min",
        "percent": "{count}%",
        "bestHabit": "“{name}”: {count, plural, one {# time} other {# times}} this week",
        "topCategory": "Top spending: {category}, {amount}",
        "bookFinished": "Book finished: {title}"
      },
      "progress": {
        "xpWeek": "+{xp} XP this week",
        "level": "Level {level}",
        "streak": "{count, plural, one {# day streak} other {# day streak}}",
        "questsDone": "Quests completed",
        "questsFailed": "Not this time",
        "noQuests": "No quests this week.",
        "badges": "Badges earned"
      },
      "lingering": {
        "intro": "No pressure: keep it, reschedule it, or let it go.",
        "tasks": "Lingering tasks",
        "overdue": "{days, plural, one {# day overdue} other {# days overdue}}",
        "postponed": "{count, plural, one {Postponed # time} other {Postponed # times}}",
        "keep": "Keep",
        "reschedule": "Reschedule",
        "drop": "Let go",
        "dayLabel": "New day for “{title}”",
        "confirm": "Confirm",
        "kept": "Kept",
        "rescheduled": "Rescheduled",
        "dropped": "Let go",
        "habits": "Habits to lighten",
        "regularity": "Kept {percent}% of the time over the last 3 weeks",
        "adjust": {
          "frequency": "Switch to {count} times a week",
          "duration": "Switch to {minutes} min",
          "pause": "Take a break"
        },
        "apply": "Lighten",
        "keepHabit": "Keep as is",
        "applied": "Lightened",
        "habitKept": "Kept as is",
        "nothing": "Nothing is lingering. Nice work!"
      },
      "observations": {
        "intro": "Over the last 4 weeks, with caution:",
        "readingMoment": "You mostly read {moment} ({percent}% of your sessions).",
        "moments": {
          "morning": "in the morning",
          "afternoon": "in the afternoon",
          "evening": "in the evening",
          "night": "at night"
        },
        "energyWorkout": "On workout days, your evening energy averages {with}/5, versus {without}/5 on other days.",
        "weekendSpending": "{percent}% of your spending happens on weekends.",
        "caution": "Trends, not certainties: see what they inspire."
      },
      "nextWeek": {
        "planned": "Already planned",
        "nothingPlanned": "Nothing planned yet: a blank page.",
        "trip": "Departure: {title}, {date}",
        "modules": "To review",
        "mealPlan": "Weekly menu",
        "mealReady": "Ready",
        "mealTodo": "To prepare",
        "sport": "Workout program",
        "sessions": "{count, plural, =0 {No sessions planned} one {# session planned} other {# sessions planned}}",
        "budget": "Weekly envelope",
        "noEnvelope": "No envelope",
        "check": "Check"
      },
      "intentions": {
        "title": "Your intentions",
        "hint": "Pick 1 or 2 intentions: they become this week's quests.",
        "proposed": "My ideas for you",
        "custom": "Write my own",
        "customLabel": "Your intention",
        "customPlaceholder": "E.g. Read before bed",
        "measure": "How do we measure it?",
        "target": "Target",
        "less": "Less",
        "more": "More",
        "add": "Add",
        "remove": "Remove “{title}”",
        "count": "{count}/2 chosen",
        "full": "2 intentions max.",
        "none": "No ideas yet: write your own."
      },
      "end": {
        "title": "Review done",
        "body": "Your week is wrapped up. A nice way to start the next one.",
        "intentions": "{count, plural, one {# intention added to your quests} other {# intentions added to your quests}}",
        "home": "Back home",
        "quests": "See my quests"
      },
      "history": {
        "title": "Past reviews",
        "empty": "Your reviews will show up here, every Sunday evening.",
        "status": {
          "DONE": "Done",
          "SKIPPED": "Skipped",
          "PENDING": "Not done"
        },
        "week": "Week of {date}",
        "intentions": "Chosen intentions",
        "noIntentions": "No intention chosen.",
        "tasks": "Sorted tasks"
      }
    },
    "metric": {
      "READING_DAYS": "{target, plural, one {Read on # day} other {Read on # different days}}",
      "WORKOUTS": "{target, plural, one {# workout} other {# workouts}}",
      "HABIT_CHECKS": "{target, plural, one {# habit checked} other {# habits checked}}",
      "MEALS_COOKED": "{target, plural, one {# planned meal cooked} other {# planned meals cooked}}",
      "TASKS_DONE": "{target, plural, one {# task done} other {# tasks done}}",
      "CHECKINS": "{target, plural, one {# evening check-in} other {# evening check-ins}}",
      "ACTIVE_DAYS": "{target, plural, one {# active day} other {# active days}}",
      "NO_SPEND_WEEKEND": "No spending this weekend"
    },
    "categories": {
      "groceries": "Groceries",
      "food": "Restaurants & cafés",
      "leisure": "Outings",
      "transport": "Transport",
      "housing": "Housing",
      "subscriptions": "Subscriptions",
      "shopping": "Shopping",
      "health": "Health",
      "travel": "Travel",
      "gifts": "Gifts",
      "other": "Other"
    }
  }
};

const TEXTS = {
  fr: extend(REVIEW_MESSAGES.fr, {
    metric: LIFE_MESSAGES.fr.progress.quests.metric,
  }),
  en: extend(REVIEW_MESSAGES.en, {
    metric: LIFE_MESSAGES.en.progress.quests.metric,
  }),
};
export type ReviewMessages = (typeof TEXTS)["fr"];

export function useReviewT(): ReviewMessages {
  return TEXTS[deviceLocale] as ReviewMessages;
}

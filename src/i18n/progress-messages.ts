/** Textes repris de fluid-web (messages/*.json : progress). Format ICU. Généré : ne pas modifier à la main (sauf la fin : textes ajoutés par `extend`). */
import { extend } from "./extend";
import { deviceLocale } from "./index";
import { LIFE_MESSAGES } from "./life-messages";

export const PROGRESS_MESSAGES = {
  "fr": {
    "title": "Progression",
    "description": "Ton XP, tes niveaux et tes séries.",
    "level": "Niveau {level}",
    "levelShort": "Niv. {level}",
    "xpLeft": "{xp} XP avant le niveau {level}",
    "maxLevel": "Niveau maximum atteint",
    "gaugeLabel": "Progression vers le niveau {level}",
    "streak": {
      "title": "Ta série",
      "days": "{count, plural, =0 {Pas encore de série} one {# jour d'affilée} other {# jours d'affilée}}",
      "jokers": "{count, plural, =0 {Plus de joker ce mois-ci} one {# joker ce mois-ci} other {# jokers ce mois-ci}}",
      "jokerLabel": "Joker",
      "multiplier": "XP x{value}",
      "todayDone": "Aujourd'hui compte déjà.",
      "todayPending": "Une action aujourd'hui pour la continuer."
    },
    "quests": {
      "title": "Quêtes de la semaine",
      "empty": "Tes quêtes arrivent lundi.",
      "done": "Réussie",
      "failed": "Pas cette fois",
      "reward": "+{xp} XP",
      "progress": "{value} sur {target}",
      "allDone": "Toutes tes quêtes de la semaine sont réussies.",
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
      "noSpend": {
        "food": "Zéro resto ni café ce week-end",
        "leisure": "Zéro sortie payante ce week-end",
        "shopping": "Zéro shopping ce week-end"
      },
      "defaultTitle": {
        "READING_DAYS": "Le rendez-vous lecture",
        "WORKOUTS": "En mouvement",
        "HABIT_CHECKS": "Fidèle à tes habitudes",
        "MEALS_COOKED": "Aux fourneaux",
        "TASKS_DONE": "Une chose après l'autre",
        "CHECKINS": "Le point du soir",
        "ACTIVE_DAYS": "Présent chaque jour",
        "NO_SPEND_WEEKEND": "Un week-end sobre"
      },
      "howItCounts": {
        "READING_DAYS": "Chaque jour avec au moins une session de lecture notée compte une fois.",
        "WORKOUTS": "Chaque séance enregistrée compte, prévue ou libre.",
        "HABIT_CHECKS": "Chaque habitude cochée compte, toutes habitudes confondues.",
        "MEALS_COOKED": "Chaque repas du planning marqué « cuisiné » compte.",
        "TASKS_DONE": "Chaque tâche cochée comme faite compte.",
        "CHECKINS": "Chaque check-in du soir terminé compte.",
        "ACTIVE_DAYS": "Un jour compte dès la première action utile.",
        "NO_SPEND_WEEKEND": "Réussie si aucune dépense n'est notée samedi et dimanche dans cette catégorie."
      },
      "detail": {
        "week": "Semaine du {from} au {to}",
        "counted": "Ce qui compte déjà",
        "nothingYet": "Rien pour l'instant : la première action fera monter la jauge.",
        "rewardLabel": "Récompense",
        "realistic": "Objectif calé sur ce que tu fais d'habitude."
      }
    },
    "badges": {
      "title": "Badges",
      "count": "{count} sur {total}",
      "earnedOn": "Obtenu le {date}",
      "locked": "À débloquer",
      "progress": "{value} sur {target}",
      "items": {
        "firstBook": {
          "name": "Premier livre",
          "desc": "Finir un premier livre."
        },
        "tenBooks": {
          "name": "Bibliothèque vivante",
          "desc": "Finir 10 livres."
        },
        "readingThirty": {
          "name": "Lecteur assidu",
          "desc": "Noter 30 sessions de lecture."
        },
        "firstWorkout": {
          "name": "Premier pas",
          "desc": "Faire une première séance."
        },
        "tenWorkouts": {
          "name": "En rythme",
          "desc": "Faire 10 séances."
        },
        "fiftyWorkouts": {
          "name": "Endurance",
          "desc": "Faire 50 séances."
        },
        "meditation30": {
          "name": "Esprit calme",
          "desc": "Méditer 30 jours."
        },
        "hundredHabits": {
          "name": "Centurion",
          "desc": "Cocher 100 habitudes."
        },
        "tenMeals": {
          "name": "Toque",
          "desc": "Cuisiner 10 repas du planning."
        },
        "firstSavingsGoal": {
          "name": "Objectif atteint",
          "desc": "Atteindre un premier objectif d'épargne."
        },
        "envelopeMonth": {
          "name": "Budget tenu",
          "desc": "Tenir ton enveloppe 4 semaines."
        },
        "firstTrip": {
          "name": "Premier voyage",
          "desc": "Partir en voyage organisé avec Armoni."
        },
        "thirtyCheckins": {
          "name": "Le point du soir",
          "desc": "Faire 30 check-ins du soir."
        },
        "fiftyTasks": {
          "name": "Efficace",
          "desc": "Faire 50 tâches."
        },
        "streak7": {
          "name": "Une semaine",
          "desc": "Être actif 7 jours d'affilée."
        },
        "streak30": {
          "name": "Un mois",
          "desc": "Être actif 30 jours d'affilée."
        },
        "streak100": {
          "name": "Cent jours",
          "desc": "Être actif 100 jours d'affilée."
        },
        "firstQuest": {
          "name": "Première quête",
          "desc": "Réussir une quête de la semaine."
        },
        "tenQuests": {
          "name": "Aventurier",
          "desc": "Réussir 10 quêtes."
        },
        "level10": {
          "name": "Niveau 10",
          "desc": "Atteindre le niveau 10."
        },
        "level25": {
          "name": "Niveau 25",
          "desc": "Atteindre le niveau 25."
        }
      },
      "all": "Tout voir",
      "less": "Réduire"
    },
    "titles": {
      "current": "Titre actuel",
      "fallback": {
        "1": "Éveillé",
        "3": "Curieux",
        "5": "Apprenti",
        "8": "Régulier",
        "12": "Constant",
        "16": "Affirmé",
        "20": "Aguerri",
        "25": "Solide",
        "30": "Inspirant",
        "40": "Accompli",
        "50": "Sage",
        "65": "Lumineux",
        "80": "Rayonnant",
        "99": "Maître de soi"
      }
    },
    "rewards": {
      "title": "Thèmes",
      "hint": "Débloqués avec les niveaux : l'accent et l'entité Armoni changent de teinte.",
      "unlockAt": "Niveau {level}",
      "selected": "Choisi",
      "entity": "Ton entité gagne en nuances et en mouvement avec les niveaux.",
      "accent": {
        "green": "Sauge",
        "ocean": "Océan",
        "lavender": "Lavande",
        "sand": "Sable",
        "rose": "Rose poudré",
        "moss": "Mousse"
      },
      "nextTheme": "Nouveau thème au niveau {level}"
    },
    "history": {
      "title": "Cette semaine",
      "empty": "Ta première action utile apparaîtra ici.",
      "backfill": "historique",
      "revoked": "annulé",
      "bonus": "aligné",
      "sources": {
        "BRIEF_READ": "Brief du matin lu",
        "CHECKIN": "Check-in du soir",
        "HABIT": "Habitude",
        "MEAL_COOKED": "Repas cuisiné",
        "TASK_DONE": "Tâche faite",
        "READING": "Session de lecture",
        "WORKOUT": "Séance de sport",
        "BOOK_FINISHED": "Livre fini",
        "ENVELOPE_WEEK": "Enveloppe de la semaine tenue",
        "SAVINGS_GOAL": "Objectif d'épargne atteint",
        "TRIP": "Voyage",
        "QUEST": "Quête réussie",
        "REVIEW": "Revue de la semaine"
      },
      "count": "{count, plural, one {# gain} other {# gains}}",
      "more": "+ {count, plural, one {# autre} other {# autres}}"
    },
    "rules": {
      "title": "Barème",
      "perDay": "{count, plural, one {# fois par jour max} other {# fois par jour max}}",
      "streakBonus": "Série : x1,5 après 7 jours, x2 après 30 jours.",
      "alignedBonus": "Action liée à une de tes aspirations : un peu plus d'XP.",
      "never": "Tu ne perds jamais d'XP ni de niveau. Seule une action annulée retire l'XP qu'elle avait donnée."
    },
    "feedback": {
      "gain": "+{xp} XP",
      "levelUp": "Niveau {level}",
      "newTitle": "Nouveau titre",
      "close": "Fermer"
    },
    "home": {
      "open": "Voir ta progression"
    },
    "back": "Retour à la progression"
  },
  "en": {
    "title": "Progress",
    "description": "Your XP, levels and streaks.",
    "level": "Level {level}",
    "levelShort": "Lv. {level}",
    "xpLeft": "{xp} XP to level {level}",
    "maxLevel": "Max level reached",
    "gaugeLabel": "Progress to level {level}",
    "streak": {
      "title": "Your streak",
      "days": "{count, plural, =0 {No streak yet} one {# day in a row} other {# days in a row}}",
      "jokers": "{count, plural, =0 {No joker left this month} one {# joker this month} other {# jokers this month}}",
      "jokerLabel": "Joker",
      "multiplier": "XP x{value}",
      "todayDone": "Today already counts.",
      "todayPending": "One action today keeps it going."
    },
    "quests": {
      "title": "This week's quests",
      "empty": "Your quests arrive on Monday.",
      "done": "Done",
      "failed": "Not this time",
      "reward": "+{xp} XP",
      "progress": "{value} of {target}",
      "allDone": "All your quests this week are done.",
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
      "noSpend": {
        "food": "No restaurants or cafés this weekend",
        "leisure": "No paid outings this weekend",
        "shopping": "No shopping this weekend"
      },
      "defaultTitle": {
        "READING_DAYS": "Reading time",
        "WORKOUTS": "On the move",
        "HABIT_CHECKS": "True to your habits",
        "MEALS_COOKED": "Home cooking",
        "TASKS_DONE": "One thing at a time",
        "CHECKINS": "Evening reflection",
        "ACTIVE_DAYS": "Show up every day",
        "NO_SPEND_WEEKEND": "A mindful weekend"
      },
      "howItCounts": {
        "READING_DAYS": "Each day with at least one logged reading session counts once.",
        "WORKOUTS": "Every logged workout counts, planned or free.",
        "HABIT_CHECKS": "Every habit you check counts, across all habits.",
        "MEALS_COOKED": "Every planned meal marked \"cooked\" counts.",
        "TASKS_DONE": "Every task checked as done counts.",
        "CHECKINS": "Every completed evening check-in counts.",
        "ACTIVE_DAYS": "A day counts from the first useful action.",
        "NO_SPEND_WEEKEND": "Done if no expense is logged on Saturday and Sunday in this category."
      },
      "detail": {
        "week": "Week of {from} to {to}",
        "counted": "What already counts",
        "nothingYet": "Nothing yet: your first action will fill the gauge.",
        "rewardLabel": "Reward",
        "realistic": "Target set from what you usually do."
      }
    },
    "badges": {
      "title": "Badges",
      "count": "{count} of {total}",
      "earnedOn": "Earned on {date}",
      "locked": "Locked",
      "progress": "{value} of {target}",
      "items": {
        "firstBook": {
          "name": "First book",
          "desc": "Finish a first book."
        },
        "tenBooks": {
          "name": "Living library",
          "desc": "Finish 10 books."
        },
        "readingThirty": {
          "name": "Steady reader",
          "desc": "Log 30 reading sessions."
        },
        "firstWorkout": {
          "name": "First step",
          "desc": "Do a first workout."
        },
        "tenWorkouts": {
          "name": "In rhythm",
          "desc": "Do 10 workouts."
        },
        "fiftyWorkouts": {
          "name": "Endurance",
          "desc": "Do 50 workouts."
        },
        "meditation30": {
          "name": "Calm mind",
          "desc": "Meditate on 30 days."
        },
        "hundredHabits": {
          "name": "Centurion",
          "desc": "Check 100 habits."
        },
        "tenMeals": {
          "name": "Chef's hat",
          "desc": "Cook 10 planned meals."
        },
        "firstSavingsGoal": {
          "name": "Goal reached",
          "desc": "Reach a first savings goal."
        },
        "envelopeMonth": {
          "name": "On budget",
          "desc": "Keep your weekly envelope 4 times."
        },
        "firstTrip": {
          "name": "First trip",
          "desc": "Go on a trip planned with Armoni."
        },
        "thirtyCheckins": {
          "name": "Evening ritual",
          "desc": "Do 30 evening check-ins."
        },
        "fiftyTasks": {
          "name": "Effective",
          "desc": "Complete 50 tasks."
        },
        "streak7": {
          "name": "One week",
          "desc": "Be active 7 days in a row."
        },
        "streak30": {
          "name": "One month",
          "desc": "Be active 30 days in a row."
        },
        "streak100": {
          "name": "A hundred days",
          "desc": "Be active 100 days in a row."
        },
        "firstQuest": {
          "name": "First quest",
          "desc": "Complete a weekly quest."
        },
        "tenQuests": {
          "name": "Adventurer",
          "desc": "Complete 10 quests."
        },
        "level10": {
          "name": "Level 10",
          "desc": "Reach level 10."
        },
        "level25": {
          "name": "Level 25",
          "desc": "Reach level 25."
        }
      },
      "all": "See all",
      "less": "Show less"
    },
    "titles": {
      "current": "Current title",
      "fallback": {
        "1": "Awakened",
        "3": "Curious",
        "5": "Apprentice",
        "8": "Steady",
        "12": "Consistent",
        "16": "Assertive",
        "20": "Seasoned",
        "25": "Grounded",
        "30": "Inspiring",
        "40": "Accomplished",
        "50": "Wise",
        "65": "Luminous",
        "80": "Radiant",
        "99": "Master of self"
      }
    },
    "rewards": {
      "title": "Themes",
      "hint": "Unlocked with levels: the accent and the Armoni entity change hue.",
      "unlockAt": "Level {level}",
      "selected": "Selected",
      "entity": "Your entity gains nuance and motion as you level up.",
      "accent": {
        "green": "Sage",
        "ocean": "Ocean",
        "lavender": "Lavender",
        "sand": "Sand",
        "rose": "Dusty rose",
        "moss": "Moss"
      },
      "nextTheme": "New theme at level {level}"
    },
    "history": {
      "title": "This week",
      "empty": "Your first useful action will show up here.",
      "backfill": "history",
      "revoked": "cancelled",
      "bonus": "aligned",
      "sources": {
        "BRIEF_READ": "Morning brief read",
        "CHECKIN": "Evening check-in",
        "HABIT": "Habit",
        "MEAL_COOKED": "Meal cooked",
        "TASK_DONE": "Task done",
        "READING": "Reading session",
        "WORKOUT": "Workout",
        "BOOK_FINISHED": "Book finished",
        "ENVELOPE_WEEK": "Weekly envelope kept",
        "SAVINGS_GOAL": "Savings goal reached",
        "TRIP": "Trip",
        "QUEST": "Quest completed",
        "REVIEW": "Weekly review"
      },
      "count": "{count, plural, one {# gain} other {# gains}}",
      "more": "+ {count} more"
    },
    "rules": {
      "title": "How XP works",
      "perDay": "{count, plural, one {up to # time a day} other {up to # times a day}}",
      "streakBonus": "Streak: x1.5 after 7 days, x2 after 30 days.",
      "alignedBonus": "Actions tied to one of your aspirations earn a little more.",
      "never": "You never lose XP or levels. Only a cancelled action takes back the XP it gave."
    },
    "feedback": {
      "gain": "+{xp} XP",
      "levelUp": "Level {level}",
      "newTitle": "New title",
      "close": "Close"
    },
    "home": {
      "open": "See your progress"
    },
    "back": "Back to progress"
  }
};

const TEXTS = {
  fr: extend(PROGRESS_MESSAGES.fr, LIFE_MESSAGES.fr.progress),
  en: extend(PROGRESS_MESSAGES.en, LIFE_MESSAGES.en.progress),
};
export type ProgressMessages = (typeof TEXTS)["fr"];

export function useProgressT(): ProgressMessages {
  return TEXTS[deviceLocale] as ProgressMessages;
}

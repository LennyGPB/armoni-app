/**
 * Textes des modules Mental, Sommeil, Animaux et Couple dans les parties communes de l'app
 * (questions, cartes, dump, progression, cerveau), ajoutés aux textes repris de fluid-web
 * (`extend.ts`). Ceux de leurs écrans : mental-, sleep-, pets- et couple-messages.ts. ICU.
 */
const fr = {
  registry: {
    MENTAL: {
      name: "Mental",
      description:
        "Ton humeur, trois bonnes choses, deux minutes pour souffler.",
      questions: {
        goal: {
          label: "Tu aimerais…",
          short: "envie",
          options: {
            lessStress: "Moins stresser",
            betterMood: "Meilleur moral",
            moreEnergy: "Plus d'énergie",
            stepBack: "Prendre du recul",
          },
        },
      },
    },
    SLEEP: {
      name: "Sommeil",
      description: "Tes nuits, ton vrai rythme, et ce qui les abîme.",
      questions: {
        hours: {
          label: "Ta nuit idéale",
          short: "nuit idéale",
          unit: "heures",
        },
        disturbs: {
          label: "Ce qui gêne tes nuits",
          short: "ce qui gêne",
          options: {
            screens: "Écrans",
            coffee: "Café",
            stress: "Stress",
            lateMeal: "Repas tardif",
            alcohol: "Alcool",
          },
        },
      },
    },
    PETS: {
      name: "Animaux",
      description: "Repas, vaccins, véto, poids : rien n'est oublié.",
      questions: {
        species: {
          label: "Qui vit avec toi ?",
          short: "animal",
          options: {
            dog: "Un chien",
            cat: "Un chat",
            rabbit: "Un lapin",
            bird: "Un oiseau",
            fish: "Un poisson",
            other: "Autre",
          },
        },
        petName: {
          label: "Son petit nom",
          short: "nom",
          placeholder: "Ex. Rocky",
        },
      },
    },
    COUPLE: {
      name: "Couple",
      description: "Les dates qui comptent, les envies, des idées de sorties.",
      questions: {
        partner: {
          label: "Ta moitié s'appelle…",
          short: "prénom",
          placeholder: "Son prénom",
        },
        likes: {
          label: "À deux, vous aimez…",
          short: "vous aimez",
          options: {
            restaurant: "Les restos",
            nature: "La nature",
            culture: "La culture",
            games: "Jouer",
            cosy: "Rester au chaud",
            sport: "Bouger",
          },
        },
        outingBudget: {
          label: "Budget d'une sortie",
          short: "budget sortie",
          options: {
            free: "Gratuit",
            lt30: "Moins de 30 €",
            "30to80": "30 à 80 €",
            gt80: "Plus de 80 €",
          },
        },
      },
    },
  },
  cards: {
    mood: {
      "1": "Journée très dure",
      "2": "Journée difficile",
      "3": "Journée moyenne",
      "4": "Bonne journée",
      "5": "Super journée",
    },
    askMood: "Comment tu te sens ?",
    busy: "Journée chargée : souffle 2 minutes",
    gratitudes:
      "{count, plural, =0 {Une bonne chose aujourd'hui ?} one {# bonne chose notée} other {# bonnes choses notées}}",
    askNight: "Tu as dormi comment ?",
    night: "{time} de sommeil",
    average: "{time} en moyenne",
    noPet: "Présente-moi ton animal",
    noPetDetail: "Repas, vaccins, véto",
    meals: "{count, plural, one {# repas à donner} other {# repas à donner}}",
    fed: "Tout le monde a mangé",
    care: "{title} {when}",
    noDate: "Une date à ne pas oublier ?",
    noDateDetail: "Anniversaire, rencontre…",
    hold: "Maintiens une carte pour la déplacer.",
    moveUp: "Monter",
    moveDown: "Descendre",
    wishes:
      "{count, plural, =0 {Note vos envies} one {# envie notée} other {# envies notées}}",
    today: "aujourd'hui",
    late: "en retard",
    inDays: "{count, plural, =1 {demain} other {dans # jours}}",
  },
  care: {
    vaccine: "Vaccin",
    vet: "Véto",
    deworm: "Vermifuge",
    flea: "Antipuces",
    grooming: "Toilettage",
    other: "Autre",
  },
  dump: {
    tools: {
      logMood: "Humeur",
      addGratitude: "Bonne chose",
      logSleep: "Nuit",
      addPetCare: "Soin",
      logPetWeight: "Poids",
      saveCoupleWish: "Envie",
      saveRecipe: "Recette",
      addImportantDate: "Date importante",
    },
    moduleNames: {
      MENTAL: "Mental",
      SLEEP: "Sommeil",
      PETS: "Animaux",
      COUPLE: "Couple",
    },
    fields: {
      mood: "Humeur",
      moodTags: "C'est lié à",
      bedTime: "Couché",
      wakeTime: "Levé",
      quality: "Tu as dormi",
      factors: "La veille",
      pet: "Animal",
      kg: "Poids (kg)",
      repeatMonths: "Revient tous les … mois",
      gratitude: "Bonne chose",
      wish: "Envie",
      detail: "Détail",
      plannedOn: "Prévue le",
    },
    moods: {
      "1": "Très dur",
      "2": "Difficile",
      "3": "Moyen",
      "4": "Bien",
      "5": "Super",
    },
    moodTags: {
      work: "Travail",
      people: "Les autres",
      rest: "Fatigue",
      body: "Corps",
      money: "Argent",
      love: "Amour",
    },
    qualities: { "1": "Mal", "2": "Moyen", "3": "Bien" },
    sleepFactors: {
      screens: "Écrans",
      coffee: "Café",
      stress: "Stress",
      lateMeal: "Repas tardif",
      alcohol: "Alcool",
    },
    careKinds: {
      vaccine: "Vaccin",
      vet: "Véto",
      deworm: "Vermifuge",
      flea: "Antipuces",
      grooming: "Toilettage",
      other: "Autre",
    },
    wishKinds: { outing: "Sortie", gift: "Cadeau" },
    dateKinds: {
      anniversary: "Notre histoire",
      birthday: "Anniversaire",
      other: "Autre",
    },
  },
  progress: {
    quests: {
      metric: {
        CALM_DAYS:
          "{target, plural, one {# jour avec un moment pour toi} other {# jours avec un moment pour toi}}",
        NIGHTS: "{target, plural, one {# nuit notée} other {# nuits notées}}",
      },
      defaultTitle: { CALM_DAYS: "Un moment pour toi", NIGHTS: "Bonnes nuits" },
      howItCounts: {
        CALM_DAYS:
          "Une humeur, une bonne chose notée ou une respiration : le jour compte.",
        NIGHTS: "Compte chaque nuit que tu notes.",
      },
    },
    badges: {
      items: {
        calm20: {
          name: "Tête légère",
          desc: "Prendre un moment pour toi 20 jours.",
        },
        nights14: { name: "Dormeur régulier", desc: "Noter 14 nuits." },
        petCare5: {
          name: "Meilleur ami",
          desc: "Faire 5 soins à temps pour ton animal.",
        },
        outings5: { name: "À deux", desc: "Vivre 5 sorties à deux." },
      },
    },
    history: {
      sources: {
        MENTAL: "Moment pour toi",
        SLEEP: "Nuit notée",
        PETS: "Soin de ton animal",
        COUPLE: "Moment à deux",
      },
    },
  },
  kinds: {
    mood: "Humeur",
    gratitude: "Bonne chose",
    sleep: "Nuit",
    pet: "Animal",
    couple: "Couple",
  },
};

const en: typeof fr = {
  registry: {
    MENTAL: {
      name: "Mind",
      description: "Your mood, three good things, two minutes to breathe.",
      questions: {
        goal: {
          label: "You would like…",
          short: "wish",
          options: {
            lessStress: "Less stress",
            betterMood: "Better mood",
            moreEnergy: "More energy",
            stepBack: "Some distance",
          },
        },
      },
    },
    SLEEP: {
      name: "Sleep",
      description: "Your nights, your real rhythm, and what spoils them.",
      questions: {
        hours: {
          label: "Your ideal night",
          short: "ideal night",
          unit: "hours",
        },
        disturbs: {
          label: "What disturbs your nights",
          short: "what disturbs",
          options: {
            screens: "Screens",
            coffee: "Coffee",
            stress: "Stress",
            lateMeal: "Late meal",
            alcohol: "Alcohol",
          },
        },
      },
    },
    PETS: {
      name: "Pets",
      description: "Meals, vaccines, vet, weight: nothing forgotten.",
      questions: {
        species: {
          label: "Who lives with you?",
          short: "pet",
          options: {
            dog: "A dog",
            cat: "A cat",
            rabbit: "A rabbit",
            bird: "A bird",
            fish: "A fish",
            other: "Other",
          },
        },
        petName: {
          label: "Its name",
          short: "name",
          placeholder: "E.g. Rocky",
        },
      },
    },
    COUPLE: {
      name: "Couple",
      description: "The dates that matter, wishes, ideas for going out.",
      questions: {
        partner: {
          label: "Your partner's name",
          short: "name",
          placeholder: "First name",
        },
        likes: {
          label: "Together, you like…",
          short: "you like",
          options: {
            restaurant: "Restaurants",
            nature: "Nature",
            culture: "Culture",
            games: "Playing",
            cosy: "Staying cosy",
            sport: "Moving",
          },
        },
        outingBudget: {
          label: "Budget for an outing",
          short: "outing budget",
          options: {
            free: "Free",
            lt30: "Under €30",
            "30to80": "€30 to €80",
            gt80: "Over €80",
          },
        },
      },
    },
  },
  cards: {
    mood: {
      "1": "A very hard day",
      "2": "A hard day",
      "3": "A so-so day",
      "4": "A good day",
      "5": "A great day",
    },
    askMood: "How do you feel?",
    busy: "Busy day: breathe for 2 minutes",
    gratitudes:
      "{count, plural, =0 {One good thing today?} one {# good thing noted} other {# good things noted}}",
    askNight: "How did you sleep?",
    night: "{time} of sleep",
    average: "{time} on average",
    noPet: "Introduce me to your pet",
    noPetDetail: "Meals, vaccines, vet",
    meals: "{count, plural, one {# meal to give} other {# meals to give}}",
    fed: "Everyone has eaten",
    care: "{title} {when}",
    noDate: "A date to remember?",
    noDateDetail: "Birthday, first date…",
    hold: "Hold a card to move it.",
    moveUp: "Move up",
    moveDown: "Move down",
    wishes:
      "{count, plural, =0 {Note your wishes} one {# wish noted} other {# wishes noted}}",
    today: "today",
    late: "overdue",
    inDays: "{count, plural, =1 {tomorrow} other {in # days}}",
  },
  care: {
    vaccine: "Vaccine",
    vet: "Vet",
    deworm: "Deworming",
    flea: "Flea treatment",
    grooming: "Grooming",
    other: "Other",
  },
  dump: {
    tools: {
      logMood: "Mood",
      addGratitude: "Good thing",
      logSleep: "Night",
      addPetCare: "Care",
      logPetWeight: "Weight",
      saveCoupleWish: "Wish",
      saveRecipe: "Recipe",
      addImportantDate: "Important date",
    },
    moduleNames: {
      MENTAL: "Mind",
      SLEEP: "Sleep",
      PETS: "Pets",
      COUPLE: "Couple",
    },
    fields: {
      mood: "Mood",
      moodTags: "It's about",
      bedTime: "To bed",
      wakeTime: "Up",
      quality: "You slept",
      factors: "The evening before",
      pet: "Pet",
      kg: "Weight (kg)",
      repeatMonths: "Every … months",
      gratitude: "Good thing",
      wish: "Wish",
      detail: "Detail",
      plannedOn: "Planned on",
    },
    moods: {
      "1": "Very hard",
      "2": "Hard",
      "3": "So-so",
      "4": "Good",
      "5": "Great",
    },
    moodTags: {
      work: "Work",
      people: "People",
      rest: "Tiredness",
      body: "Body",
      money: "Money",
      love: "Love",
    },
    qualities: { "1": "Badly", "2": "So-so", "3": "Well" },
    sleepFactors: {
      screens: "Screens",
      coffee: "Coffee",
      stress: "Stress",
      lateMeal: "Late meal",
      alcohol: "Alcohol",
    },
    careKinds: {
      vaccine: "Vaccine",
      vet: "Vet",
      deworm: "Deworming",
      flea: "Flea treatment",
      grooming: "Grooming",
      other: "Other",
    },
    wishKinds: { outing: "Outing", gift: "Gift" },
    dateKinds: {
      anniversary: "Our story",
      birthday: "Birthday",
      other: "Other",
    },
  },
  progress: {
    quests: {
      metric: {
        CALM_DAYS:
          "{target, plural, one {# day with a moment for you} other {# days with a moment for you}}",
        NIGHTS: "{target, plural, one {# night noted} other {# nights noted}}",
      },
      defaultTitle: { CALM_DAYS: "A moment for you", NIGHTS: "Good nights" },
      howItCounts: {
        CALM_DAYS:
          "A mood, a good thing noted or a breathing session: the day counts.",
        NIGHTS: "Counts every night you note.",
      },
    },
    badges: {
      items: {
        calm20: {
          name: "Light mind",
          desc: "Take a moment for yourself on 20 days.",
        },
        nights14: { name: "Steady sleeper", desc: "Note 14 nights." },
        petCare5: {
          name: "Best friend",
          desc: "Give 5 care appointments to your pet on time.",
        },
        outings5: { name: "Just us two", desc: "Live 5 outings together." },
      },
    },
    history: {
      sources: {
        MENTAL: "Moment for you",
        SLEEP: "Night noted",
        PETS: "Pet care",
        COUPLE: "Time together",
      },
    },
  },
  kinds: {
    mood: "Mood",
    gratitude: "Good thing",
    sleep: "Night",
    pet: "Pet",
    couple: "Couple",
  },
};

export const LIFE_MESSAGES = { fr, en };

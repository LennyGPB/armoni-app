import type { ReactNode } from "react";
import { Circle, Path, Rect } from "react-native-svg";

import {
  Base,
  BoltIcon,
  BirdIcon,
  BookIcon,
  CatIcon,
  CupIcon,
  DumbbellIcon,
  FishIcon,
  FoodIcon,
  GlassIcon,
  LeafIcon,
  PawIcon,
  PhoneIcon,
  RabbitIcon,
  RepeatIcon,
  SmileIcon,
  SunIcon,
  UserIcon,
  WindIcon,
  type IconComponent,
} from "@/ui/icons";

const icon = (children: ReactNode): IconComponent =>
  function ChoiceIcon(p) {
    return <Base {...p}>{children}</Base>;
  };

const Down = icon(
  <>
    <Path d="M4 7l6 6 3-3 7 7" />
    <Path d="M20 12v5h-5" />
  </>,
);
const Mountain = icon(<Path d="M3 19 9.5 7l4 7 2-3L21 19z" />);
const Columns = icon(
  <Path d="M4 9.5 12 4l8 5.5zM6.5 10v7M12 10v7M17.5 10v7M4 20h16" />,
);
const Building = icon(
  <>
    <Path d="M5 20V5.5h8V20M13 10h6v10M3.5 20h17" />
    <Path d="M8 9h2M8 12.5h2M8 16h2M16 13.5v.01M16 16.5v.01" />
  </>,
);
export const HeartIcon = icon(
  <Path d="M12 19.5S4 15 4 9.3A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.3c0 5.7-8 10.2-8 10.2z" />,
);
const Timer = icon(
  <>
    <Circle cx="12" cy="13.5" r="6.5" />
    <Path d="M12 10v3.5l2.2 1.5M10 3.5h4" />
  </>,
);
const Stretch = icon(
  <>
    <Circle cx="7" cy="6" r="1.8" />
    <Path d="M4 19h7l3-7 6-5M7 10.5l2.5 4" />
  </>,
);
const Cart = icon(
  <>
    <Path d="M3.5 5H6l2 10h9l2-7.5H7" />
    <Circle cx="9.5" cy="18.8" r="1.2" />
    <Circle cx="16" cy="18.8" r="1.2" />
  </>,
);
const Car = icon(
  <>
    <Path d="M4 16.5v-4l2-5.5h12l2 5.5v4zM4.5 12h15" />
    <Path d="M6.5 16.5v2M17.5 16.5v2M7.5 14.2v.01M16.5 14.2v.01" />
  </>,
);
const Bag = icon(<Path d="M5.5 8.5h13l1 11h-15zM9 11V7.5a3 3 0 0 1 6 0V11" />);
const Dots = icon(<Path d="M6 12v.01M12 12v.01M18 12v.01" />);
const Tablet = icon(
  <>
    <Rect x="6" y="3.5" width="12" height="17" rx="2.2" />
    <Path d="M9 8h6M9 11h6M9 14h3.5" />
  </>,
);
const Headphones = icon(
  <Path d="M4.5 15v-2.5a7.5 7.5 0 0 1 15 0V15M4.5 14h3v5.5h-2a1 1 0 0 1-1-1zM19.5 14h-3v5.5h2a1 1 0 0 0 1-1z" />,
);

/** Icône d'une réponse, par `MODULE.question.option` (les réponses sans icône restent en texte). */
const ICONS: Record<string, IconComponent> = {
  "READING.format.paper": BookIcon,
  "READING.format.ereader": Tablet,
  "READING.format.audio": Headphones,
  "FOOD.goal.healthy": LeafIcon,
  "FOOD.goal.bulk": DumbbellIcon,
  "FOOD.goal.weightLoss": Down,
  "FOOD.goal.cheapFast": BoltIcon,
  "FOOD.goal.pleasure": SmileIcon,
  "TRAVEL.style.adventure": Mountain,
  "TRAVEL.style.relax": SunIcon,
  "TRAVEL.style.culture": Columns,
  "TRAVEL.style.nature": LeafIcon,
  "TRAVEL.style.city": Building,
  "SPORT.goal.fitness": HeartIcon,
  "SPORT.goal.muscle": DumbbellIcon,
  "SPORT.goal.weightLoss": Down,
  "SPORT.goal.endurance": Timer,
  "SPORT.goal.flexibility": Stretch,
  "SPORT.equipment.none": UserIcon,
  "SPORT.equipment.dumbbells": DumbbellIcon,
  "SPORT.equipment.gym": Building,
  "BUDGET.watch.groceries": Cart,
  "BUDGET.watch.outings": GlassIcon,
  "BUDGET.watch.subscriptions": RepeatIcon,
  "BUDGET.watch.transport": Car,
  "BUDGET.watch.shopping": Bag,
  "BUDGET.watch.other": Dots,
  "MENTAL.goal.lessStress": WindIcon,
  "MENTAL.goal.betterMood": SmileIcon,
  "MENTAL.goal.moreEnergy": BoltIcon,
  "MENTAL.goal.stepBack": Mountain,
  "SLEEP.disturbs.screens": PhoneIcon,
  "SLEEP.disturbs.coffee": CupIcon,
  "SLEEP.disturbs.stress": BoltIcon,
  "SLEEP.disturbs.lateMeal": FoodIcon,
  "SLEEP.disturbs.alcohol": GlassIcon,
  "PETS.species.dog": PawIcon,
  "PETS.species.cat": CatIcon,
  "PETS.species.rabbit": RabbitIcon,
  "PETS.species.bird": BirdIcon,
  "PETS.species.fish": FishIcon,
  "PETS.species.other": Dots,
  "COUPLE.likes.restaurant": FoodIcon,
  "COUPLE.likes.nature": LeafIcon,
  "COUPLE.likes.culture": Columns,
  "COUPLE.likes.games": SmileIcon,
  "COUPLE.likes.cosy": CupIcon,
  "COUPLE.likes.sport": DumbbellIcon,
};

export const choiceIcon = (
  module: string,
  question: string,
  option: string,
): IconComponent | undefined => ICONS[`${module}.${question}.${option}`];

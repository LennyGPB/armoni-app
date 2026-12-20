// Point d'entrée : l'app (expo-router), puis le widget, qui répond aussi quand l'app est fermée.
import "expo-router/entry";

import { registerWidget } from "./src/widget";

registerWidget();

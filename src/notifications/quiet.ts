import { LogBox } from "react-native";

// Expo Go prévient à chaque lancement que les notifications envoyées par un serveur n'y marchent
// pas. Les nôtres sont programmées sur le téléphone : rien à signaler. À importer en premier.
LogBox.ignoreLogs([
  "`expo-notifications` functionality is not fully supported in Expo Go",
  "[expo-notifications] Push notifications (remote notifications) are unavailable",
]);

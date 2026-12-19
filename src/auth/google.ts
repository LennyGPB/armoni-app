import { Platform, TurboModuleRegistry } from "react-native";

import { ApiError } from "@/lib/api";

/** Identifiant du client « Web » : celui que l'API accepte (GOOGLE_CLIENT_IDS). Pas un secret. */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

/**
 * Fenêtre Google du téléphone → jeton d'identité, vérifié ensuite par l'API. `null` : fermée.
 * Module natif absent d'Expo Go : chargé seulement s'il existe. iOS : pas encore configuré.
 */
export async function googleIdToken(): Promise<string | null> {
  if (
    Platform.OS !== "android" ||
    !WEB_CLIENT_ID ||
    !TurboModuleRegistry.get("RNGoogleSignin")
  )
    throw new ApiError(501, "google_not_configured");
  const { GoogleSignin } =
    await import("@react-native-google-signin/google-signin");
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  // Sinon le dernier compte est repris d'office, sans laisser le choix.
  await GoogleSignin.signOut();
  const response = await GoogleSignin.signIn();
  if (response.type !== "success") return null;
  if (!response.data.idToken) throw new ApiError(401, "unknown");
  return response.data.idToken;
}

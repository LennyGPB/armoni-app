import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { readLink, type SharedLink } from "./page";
import { photoAvailable, shrinkPhoto, type Photo } from "./photo";

/** Ce qu'une autre app vient de partager avec Armoni (menu « Partager » du téléphone). */
export type Incoming = { text: string; photo?: Photo; link?: SharedLink };

const available =
  Platform.OS !== "web" && requireOptionalNativeModule("ExpoSharing") !== null;

/** Une seule lecture par partage : il est effacé aussitôt. null : déjà lu (app rouverte). */
export async function takeIncoming(): Promise<Incoming | null> {
  if (!available) return null;
  // Chargée à la demande : la bibliothèque lève une erreur sans son module natif.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const sharing = require("expo-sharing") as typeof import("expo-sharing");
  const [first] = sharing.getSharedPayloads();
  sharing.clearSharedPayloads();
  if (!first?.value) return null;
  if (first.shareType === "image") {
    if (!photoAvailable) throw new Error("photo_unavailable");
    return { text: "", photo: await shrinkPhoto(first.value) };
  }
  if (first.shareType !== "text" && first.shareType !== "url") return null;
  const link = await readLink(first.value);
  return link ? { text: "", link } : { text: first.value.trim() };
}

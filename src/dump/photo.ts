import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

/** Photo réduite, prête à partir : l'aperçu et ce que l'API reçoit (jamais enregistrée). */
export type Photo = { uri: string; base64: string };

/** Absents d'Expo Go et des anciennes builds : les boutons photo disparaissent. */
const has = (name: string) =>
  Platform.OS !== "web" && requireOptionalNativeModule(name) !== null;
export const photoAvailable =
  has("ExponentImagePicker") && has("ExpoImageManipulator");

/** Assez pour lire un ticket, assez léger pour un réseau mobile. */
const MAX_SIDE = 1568;

// Chargés à la demande : ces bibliothèques lèvent une erreur sans leur module natif.
/* eslint-disable @typescript-eslint/no-require-imports */
const picker = () =>
  require("expo-image-picker") as typeof import("expo-image-picker");
const manipulator = () =>
  require("expo-image-manipulator") as typeof import("expo-image-manipulator");
/* eslint-enable @typescript-eslint/no-require-imports */

export async function shrinkPhoto(uri: string): Promise<Photo> {
  const { ImageManipulator, SaveFormat } = manipulator();
  let image = await ImageManipulator.manipulate(uri).renderAsync();
  if (Math.max(image.width, image.height) > MAX_SIDE)
    image = await ImageManipulator.manipulate(image)
      .resize(
        image.width > image.height ? { width: MAX_SIDE } : { height: MAX_SIDE },
      )
      .renderAsync();
  const saved = await image.saveAsync({
    base64: true,
    compress: 0.6,
    format: SaveFormat.JPEG,
  });
  if (!saved.base64) throw new Error("photo_failed");
  return { uri: saved.uri, base64: saved.base64.replace(/\s/g, "") };
}

export class CameraDenied extends Error {}

/** Photo prise ou choisie ; null si on renonce. */
export async function takePhoto(
  from: "camera" | "library",
): Promise<Photo | null> {
  const lib = picker();
  if (from === "camera") {
    const { granted } = await lib.requestCameraPermissionsAsync();
    if (!granted) throw new CameraDenied();
  }
  const result = await (from === "camera"
    ? lib.launchCameraAsync({ mediaTypes: ["images"] })
    : lib.launchImageLibraryAsync({ mediaTypes: ["images"] }));
  const asset = result.canceled ? null : result.assets[0];
  return asset ? shrinkPhoto(asset.uri) : null;
}

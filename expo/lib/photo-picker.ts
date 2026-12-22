import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// The photo library picker. The module is only in phone builds made after it was added.
type Picker = typeof import("expo-image-picker");
const picker: Picker | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") ? (require("expo-image-picker") as Picker) : null;

type Manipulator = typeof import("expo-image-manipulator");
const manipulator: Manipulator | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoImageManipulator") ? (require("expo-image-manipulator") as Manipulator) : null;

// Both are needed: a photo straight from the camera is too large to send.
export const photoPickerAvailable = picker !== null && manipulator !== null;

// The server takes photos up to this many base64 characters.
export const MAX_PHOTO_BASE64 = 900_000;
const sizes: [number, number][] = [[1600, 0.6], [1280, 0.5], [960, 0.45]];

/** Shrinks a photo until it is small enough to send; null when it cannot be made to fit. */
async function shrink(uri: string, width: number): Promise<string | null> {
  if (!manipulator) return null;
  for (const [edge, compress] of sizes) {
    const result = await manipulator.manipulateAsync(uri, width > edge ? [{ resize: { width: edge } }] : [], {
      compress,
      format: manipulator.SaveFormat.JPEG,
      base64: true,
    });
    if (result.base64 && result.base64.length <= MAX_PHOTO_BASE64) return result.base64;
  }
  return null;
}

export interface PickedPhoto {
  uri: string;
  base64: string;
  contentType: "image/jpeg";
}

/** Opens the phone's photo library; resolves with the chosen photos (`skipped` counts ones too large to send). */
export async function pickPhotos(limit: number): Promise<{ photos: PickedPhoto[]; skipped: number }> {
  if (!picker || limit <= 0) return { photos: [], skipped: 0 };
  const result = await picker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 1,
    exif: false,
  });
  if (result.canceled) return { photos: [], skipped: 0 };
  const photos: PickedPhoto[] = [];
  let skipped = 0;
  for (const asset of result.assets.slice(0, limit)) {
    const base64 = await shrink(asset.uri, asset.width).catch(() => null);
    if (base64) photos.push({ uri: asset.uri, base64, contentType: "image/jpeg" });
    else skipped += 1;
  }
  return { photos, skipped };
}

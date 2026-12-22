import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// The photo library picker. The module is only in phone builds made after it was added.
type Picker = typeof import("expo-image-picker");
const picker: Picker | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") ? (require("expo-image-picker") as Picker) : null;

export const photoPickerAvailable = picker !== null;

export interface PickedPhoto {
  uri: string;
  base64: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
}

/** Opens the phone's photo library; resolves with the chosen photos, or none when the person backs out. */
export async function pickPhotos(limit: number): Promise<PickedPhoto[]> {
  if (!picker || limit <= 0) return [];
  const result = await picker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 0.6,
    base64: true,
    exif: false,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, limit).flatMap((asset) => {
    if (!asset.base64) return [];
    const type = asset.mimeType === "image/png" || asset.mimeType === "image/webp" ? asset.mimeType : "image/jpeg";
    return [{ uri: asset.uri, base64: asset.base64, contentType: type }];
  });
}

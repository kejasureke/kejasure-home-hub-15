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
async function shrink(uri: string, width: number, steps: [number, number][] = sizes, max = MAX_PHOTO_BASE64): Promise<string | null> {
  if (!manipulator) return null;
  for (const [edge, compress] of steps) {
    const result = await manipulator.manipulateAsync(uri, width > edge ? [{ resize: { width: edge } }] : [], {
      compress,
      format: manipulator.SaveFormat.JPEG,
      base64: true,
    });
    if (result.base64 && result.base64.length <= max) return result.base64;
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

// Identity photos travel three to a request, so each is kept much smaller than a listing photo.
export const MAX_DOCUMENT_BASE64 = 320_000;
const documentSizes: [number, number][] = [[1100, 0.5], [900, 0.45], [720, 0.4], [600, 0.35]];

/** Opens the phone's camera for one photo; `reason` says why there is none, and is absent when the person backed out. */
export async function takePhoto(front: boolean): Promise<{ photo: PickedPhoto } | { reason?: string }> {
  if (!picker) return { reason: "The camera needs the latest version of the app." };
  try {
    if (Platform.OS !== "web") {
      const permission = await picker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return { reason: permission.canAskAgain ? "The camera was not allowed." : "The camera is turned off for KejaSure. Turn it on in your phone's Settings." };
      }
    }
    const result = await picker.launchCameraAsync({
      mediaTypes: ["images"],
      cameraType: front ? picker.CameraType.front : picker.CameraType.back,
      quality: 0.8,
      exif: false,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return {};
    const base64 = await shrink(asset.uri, asset.width, documentSizes, MAX_DOCUMENT_BASE64).catch(() => null);
    return base64 ? { photo: { uri: asset.uri, base64, contentType: "image/jpeg" } } : { reason: "That photo could not be prepared. Try again." };
  } catch {
    return { reason: "The camera could not be opened on this device." };
  }
}

// A profile photo is shown small: a square crop, shrunk well below a listing photo.
export const MAX_AVATAR_BASE64 = 400_000;
const avatarSizes: [number, number][] = [[640, 0.7], [480, 0.6], [360, 0.5]];

/** One square profile photo from the camera or the photo library; `reason` is absent when the person backed out. */
export async function pickProfilePhoto(source: "camera" | "library"): Promise<{ photo: PickedPhoto } | { reason?: string }> {
  if (!picker || !manipulator) return { reason: "Profile photos need the latest version of the app." };
  try {
    if (source === "camera" && Platform.OS !== "web") {
      const permission = await picker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return { reason: permission.canAskAgain ? "The camera was not allowed." : "The camera is turned off for KejaSure. Turn it on in your phone's Settings." };
      }
    }
    const options = { mediaTypes: ["images" as const], allowsEditing: true, aspect: [1, 1] as [number, number], quality: 0.9, exif: false };
    const result =
      source === "camera"
        ? await picker.launchCameraAsync({ ...options, cameraType: picker.CameraType.front })
        : await picker.launchImageLibraryAsync(options);
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return {};
    const base64 = await shrink(asset.uri, asset.width, avatarSizes, MAX_AVATAR_BASE64).catch(() => null);
    return base64 ? { photo: { uri: asset.uri, base64, contentType: "image/jpeg" } } : { reason: "That photo could not be prepared. Try another one." };
  } catch {
    return { reason: source === "camera" ? "The camera could not be opened on this device." : "Your photos could not be opened on this device." };
  }
}

import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// The phone's location. The module is only in phone builds made after it was added.
type Location = typeof import("expo-location");
const location: Location | null = Platform.OS === "web" || requireOptionalNativeModule("ExpoLocation") ? (require("expo-location") as Location) : null;

export const locationAvailable = location !== null;

import type { Spot } from "./spot";

export { isInKenya, spotLabel, type Spot } from "./spot";

/** Asks for location while the app is open; a plain-language reason when it cannot be used. */
export async function allowLocation(): Promise<string | null> {
  if (!location) return "Location needs the latest version of the app.";
  try {
    const permission = await location.requestForegroundPermissionsAsync();
    if (permission.granted) return null;
    return permission.canAskAgain ? "Location was not allowed." : "Location is turned off for KejaSure. Turn it on in your phone's Settings.";
  } catch {
    return "Location isn't available on this device.";
  }
}

/** Where the phone is now, or the reason it cannot be read. */
export async function currentSpot(): Promise<{ spot: Spot } | { reason: string }> {
  const refused = await allowLocation();
  if (refused || !location) return { reason: refused ?? "Location needs the latest version of the app." };
  try {
    const position = await location.getCurrentPositionAsync({ accuracy: location.Accuracy.High });
    return { spot: { latitude: position.coords.latitude, longitude: position.coords.longitude } };
  } catch {
    return { reason: "Your location could not be read. Check that location is on and try again." };
  }
}

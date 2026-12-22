import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// The camera that reads a code. The module is only in phone builds made after it was added.
type CameraModule = typeof import("expo-camera");
const camera: CameraModule | null = Platform.OS !== "web" && requireOptionalNativeModule("ExpoCamera") ? (require("expo-camera") as CameraModule) : null;

export const scannerAvailable = camera !== null;

/** Asks to use the camera; a plain-language reason when it cannot be used. */
export async function allowScanner(): Promise<string | null> {
  if (!camera) return "Scanning a code needs the camera in the phone app. Update KejaSure and try again.";
  try {
    const permission = await camera.Camera.requestCameraPermissionsAsync();
    if (permission.granted) return null;
    return permission.canAskAgain ? "The camera was not allowed." : "The camera is turned off for KejaSure. Turn it on in your phone's Settings.";
  } catch {
    return "The camera could not be opened on this device.";
  }
}

/** A live camera that reports each QR code it sees. */
export function ScanCamera({ onCode }: { onCode: (text: string) => void }) {
  if (!camera) return null;
  return (
    <camera.CameraView
      style={{ flex: 1 }}
      facing="back"
      barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      onBarcodeScanned={(result) => onCode(result.data)}
    />
  );
}

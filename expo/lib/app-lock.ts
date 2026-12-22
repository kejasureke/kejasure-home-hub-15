import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireOptionalNativeModule } from "expo";
import { useSyncExternalStore } from "react";

// Face ID / fingerprint unlock. The module is only in phone builds made after it was added.
type Auth = typeof import("expo-local-authentication");
const auth: Auth | null = requireOptionalNativeModule("ExpoLocalAuthentication") ? (require("expo-local-authentication") as Auth) : null;

const KEY = "kejasure.app-lock";
let enabled = false;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

const ready = AsyncStorage.getItem(KEY)
  .then((saved) => {
    enabled = saved === "on" && auth !== null;
  })
  .catch(() => undefined)
  .finally(() => {
    loaded = true;
    emit();
  });

export const lockSettled = () => ready;
export const lockEnabledNow = () => enabled;

/** Why the lock cannot be used on this phone, or null when it can. */
export async function lockUnavailableReason(): Promise<string | null> {
  if (!auth) return "Not available in this version of the app.";
  try {
    if (!(await auth.hasHardwareAsync())) return "This phone has no Face ID or fingerprint reader.";
    if (!(await auth.isEnrolledAsync())) return "Set up Face ID or a fingerprint in your phone's settings first.";
    return null;
  } catch {
    return "Not available on this phone.";
  }
}

/** Asks for Face ID, fingerprint or the phone's passcode. */
export async function unlock(reason: string): Promise<boolean> {
  if (!auth) return false;
  try {
    const result = await auth.authenticateAsync({ promptMessage: reason, cancelLabel: "Cancel" });
    return result.success;
  } catch {
    return false;
  }
}

/** Turning the lock on or off needs a successful unlock first. */
export async function setLock(next: boolean): Promise<boolean> {
  if (!(await unlock(next ? "Turn on app lock" : "Turn off app lock"))) return false;
  enabled = next;
  emit();
  await AsyncStorage.setItem(KEY, next ? "on" : "off").catch(() => undefined);
  return true;
}

export function useLock(): { enabled: boolean; loaded: boolean } {
  const on = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => (loaded ? (enabled ? 2 : 1) : 0),
    () => 0,
  );
  return { enabled: on === 2, loaded: on !== 0 };
}

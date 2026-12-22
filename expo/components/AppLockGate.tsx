import { useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { lockEnabledNow, lockSettled, unlock, useLock } from "@/lib/app-lock";
import { space, useThemeColors } from "@/lib/theme";

// Away for longer than this and the app asks again.
const GRACE_MS = 60_000;

/** Covers the app until Face ID, fingerprint or the phone's passcode unlocks it, when the person turned app lock on. */
export function AppLockGate() {
  const colors = useThemeColors();
  const { enabled, loaded } = useLock();
  const [locked, setLocked] = useState(false);
  const leftAt = useRef<number | null>(null);
  const asking = useRef(false);

  const ask = () => {
    if (asking.current) return;
    asking.current = true;
    void unlock("Unlock KejaSure")
      .then((ok) => {
        if (ok) setLocked(false);
      })
      .finally(() => {
        asking.current = false;
      });
  };

  // Lock on launch when the lock was already on.
  useEffect(() => {
    let cancelled = false;
    void lockSettled().then(() => {
      if (!cancelled) setLocked((current) => current || startedLocked());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (locked) ask();
  }, [locked]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") leftAt.current = Date.now();
      if (state === "active" && enabled && leftAt.current !== null && Date.now() - leftAt.current > GRACE_MS) setLocked(true);
      if (state === "active") leftAt.current = null;
    });
    return () => subscription.remove();
  }, [enabled]);

  if (!loaded || !enabled || !locked) return null;
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, alignItems: "center", justifyContent: "center", padding: space.margin, gap: space.item }]}>
      <Text accessibilityRole="header" className="text-[22px] font-bold">
        KejaSure is locked
      </Text>
      <Text className="text-center text-[15px] text-muted-foreground">Unlock with Face ID, your fingerprint or your phone's passcode.</Text>
      <Button className="mt-item" onPress={ask}>
        Unlock
      </Button>
    </View>
  );
}

let checkedLaunch = false;
/** True once per launch: the first read of a lock that was already on. */
function startedLocked(): boolean {
  if (checkedLaunch) return false;
  checkedLaunch = true;
  return lockEnabledNow();
}

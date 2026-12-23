// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme } from "nativewind";
import { useLayoutEffect } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppLockGate } from "../components/AppLockGate";
import { PriceWatcher } from "../components/PriceWatcher";
import { LovableApiGate } from "../components/lovable-api-gate";
import { LovablePreviewErrorReporter } from "../components/lovable-preview-error-reporter";
import { isEmbeddedWeb, LovablePreviewSafeArea } from "../components/lovable-preview-safe-area";
import { LovablePreviewTextSelection } from "../components/lovable-preview-text-selection";
import { LovableSimulatorGuard } from "../components/lovable-simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { navigationThemes, useAppColorScheme } from "../lib/theme";
import { ToastHost } from "../components/ui/Toast";

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void } };
};

// KejaSure is dark by the owner's rule and never follows the system; app.json pins the phones, this pins Quick view.
const userInterfaceStyle: "light" | "dark" | "automatic" = "dark";

// A screen opened directly by a reload gets the home screen under it, so back works.
// Resolved from existing routes: an anchor naming a missing route throws on launch.
const homeRoutes =
  __DEV__ && isEmbeddedWeb
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

/** Returns the route name of the app's home screen, or undefined when there is no single one. */
function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  // A group without its own _layout names its home route "(group)/index".
  const group = groups[0];
  // Expo Router splits an array group such as "(home,search)" into routes named per member.
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const entranceReady = useEntranceReady();

  useLayoutEffect(() => {
    // Native applies app.json's userInterfaceStyle itself; on web nothing reads it, so seed NativeWind's store.
    if (Platform.OS !== "web") return;
    colorScheme.set(userInterfaceStyle === "automatic" ? "system" : userInterfaceStyle);
  }, []);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <LovablePreviewErrorReporter>
          <LovablePreviewSafeArea>
            <LovableSimulatorGuard>
              <ThemeProvider value={navigationThemes[scheme]}>
                <LovablePreviewTextSelection />
                <ReduceMotionSync />
                <OSBridge />
                <StatusBar style="auto" />
                <LovableApiGate>
                  <ExpandHost>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        ...platformStackOptions,
                      }}
                    >
                      <Stack.Screen name="(tabs)" options={{ title: "Home" }} />
                      <Stack.Screen name="sign-in" options={{ presentation: "modal", headerShown: true, title: "Sign in" }} />
                      <Stack.Screen name="name" options={{ presentation: "modal", headerShown: true, title: "Your name" }} />
                      <Stack.Screen name="profile-photo" options={{ presentation: "modal", headerShown: true, title: "Profile photo" }} />
                      <Stack.Screen
                        name="delete-account"
                        options={{ presentation: "modal", headerShown: true, title: "Delete account" }}
                      />
                      <Stack.Screen name="my-bookings" options={{ headerShown: true, title: "My Bookings" }} />
                      <Stack.Screen name="request/[id]" options={{ presentation: "modal", headerShown: true, title: "Request" }} />
                      <Stack.Screen name="saved-searches" options={{ headerShown: true, title: "Saved Searches" }} />
                      <Stack.Screen name="settings" options={{ headerShown: true, title: "Settings" }} />
                      <Stack.Screen name="help" options={{ headerShown: true, title: "Help & Support" }} />
                      <Stack.Screen name="chat/[id]" options={{ headerShown: true, title: "Chat" }} />
                      <Stack.Screen name="new-message" options={{ presentation: "modal", headerShown: true, title: "New Message" }} />
                      <Stack.Screen name="chat-actions" options={{ presentation: "modal", headerShown: true, title: "Chat" }} />
                      <Stack.Screen name="chat-phone" options={{ presentation: "modal", headerShown: true, title: "Reveal Phone Number" }} />
                      <Stack.Screen name="report-message" options={{ presentation: "modal", headerShown: true, title: "Report message" }} />
                      <Stack.Screen name="filters" options={{ presentation: "modal", headerShown: true, title: "Refine" }} />
                      <Stack.Screen name="explore-filters" options={{ presentation: "modal", headerShown: true, title: "Quick filters" }} />
                      <Stack.Screen name="location" options={{ presentation: "modal", headerShown: true, title: "Location" }} />
                      <Stack.Screen name="campus" options={{ presentation: "modal", headerShown: true, title: "Campus" }} />
                      <Stack.Screen name="ai-match" options={{ headerShown: true, title: "KejaSure AI Match" }} />
                      <Stack.Screen name="area-intel/index" options={{ headerShown: true, title: "Neighborhood Intelligence" }} />
                      <Stack.Screen name="area-intel/[estate]" options={{ headerShown: true, title: "Area" }} />
                      <Stack.Screen name="map" options={{ headerShown: true, title: "Map" }} />
                      <Stack.Screen name="compare-select" options={{ presentation: "modal", headerShown: true, title: "Compare Properties" }} />
                      <Stack.Screen name="compare" options={{ headerShown: true, title: "Compare (2)" }} />
                      <Stack.Screen name="notifications" options={{ headerShown: true, title: "Notifications" }} />
                      <Stack.Screen name="provider" options={{ headerShown: true, title: "Dashboard" }} />
                      <Stack.Screen name="listing-form" options={{ presentation: "modal", headerShown: true, title: "New listing" }} />
                      <Stack.Screen name="report-listing" options={{ presentation: "modal", headerShown: true, title: "Report listing" }} />
                      <Stack.Screen name="review/[id]" options={{ presentation: "modal", headerShown: true, title: "Write a review" }} />
                      <Stack.Screen name="blocked" options={{ headerShown: true, title: "Blocked users" }} />
                      <Stack.Screen name="listing-alerts" options={{ headerShown: true, title: "New Listing Alerts" }} />
                      <Stack.Screen name="scam-check" options={{ headerShown: true, title: "Scam check" }} />
                      <Stack.Screen name="disputes" options={{ headerShown: true, title: "Disputes & Safety" }} />
                      <Stack.Screen name="linked-computers" options={{ headerShown: true, title: "Linked computers" }} />
                      <Stack.Screen name="verification" options={{ headerShown: true, title: "Verification" }} />
                      <Stack.Screen name="price-alerts" options={{ headerShown: true, title: "Price Drop Alerts" }} />
                      <Stack.Screen name="move-in/[id]" options={{ headerShown: true, title: "Move-in checklist" }} />
                      <Stack.Screen name="viewing-note/[id]" options={{ presentation: "modal", headerShown: true, title: "Viewing notes" }} />
                      <Stack.Screen name="reschedule/[id]" options={{ presentation: "modal", headerShown: true, title: "Reschedule" }} />
                      <Stack.Screen name="service-request/[id]" options={{ presentation: "modal", headerShown: true, title: "Request service" }} />
                    </Stack>
                  </ExpandHost>
                </LovableApiGate>
                <ToastHost />
                <PriceWatcher />
                <AppLockGate />
              </ThemeProvider>
            </LovableSimulatorGuard>
          </LovablePreviewSafeArea>
        </LovablePreviewErrorReporter>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

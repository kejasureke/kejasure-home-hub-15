import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Idea: every home is a signboard you can trust: photo, price plate, estate, verified.
// `board` is the green signboard band behind the Home greeting, the same in both appearances.
// `gold` marks featured homes only; `plate` is the white price plate on every photo.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f7f8f7",
    foreground: "#0d1a13",
    card: "#ffffff",
    cardForeground: "#0d1a13",
    primary: "#1a6b3c",
    primaryForeground: "#ffffff",
    secondary: "#e9ece9",
    secondaryForeground: "#0d1a13",
    muted: "#e9ece9",
    mutedForeground: "#55635b",
    destructive: "#c81e1e",
    destructiveForeground: "#ffffff",
    border: "#e1e5e1",
    input: "#e9ece9",
    gold: "#8a5a00",
    plate: "#ffffff",
    plateInk: "#0d1a13",
    board: "#1a6b3c",
    boardInk: "#ffffff",
  },
  dark: {
    background: "#0c1410",
    foreground: "#f2f5f3",
    card: "#15211b",
    cardForeground: "#f2f5f3",
    primary: "#3aa869",
    primaryForeground: "#06140c",
    secondary: "#1d2b24",
    secondaryForeground: "#f2f5f3",
    muted: "#1d2b24",
    mutedForeground: "#9aa8a0",
    destructive: "#ff5a4f",
    destructiveForeground: "#1a0502",
    border: "#26352d",
    input: "#1d2b24",
    gold: "#f5a623",
    plate: "#ffffff",
    plateInk: "#0d1a13",
    board: "#1a6b3c",
    boardInk: "#ffffff",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

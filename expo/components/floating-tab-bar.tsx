import type { BottomTabBarProps } from "expo-router/js-tabs";

import type { TabAction } from "./tab-action-shared";

/** Bottom space a tab screen's scroll content needs to clear the tab bar. Native tab bars inset content themselves. */
export function useTabBarClearance(): number {
  return 0;
}

/** iPhone keeps its native glass tab bar; Android and Quick view draw the floating capsule (see the platform files). */
export function FloatingTabBar(
  _props: BottomTabBarProps & { action?: TabAction },
) {
  return null;
}

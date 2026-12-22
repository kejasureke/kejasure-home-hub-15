import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";

import type { TabAction } from "./tab-action-shared";

const BAR_HEIGHT = 62;
const BAR_GAP = 16;

/** Bottom space a tab screen's scroll content needs to clear the floating tab bar (Quick view and Android). */
export function useTabBarClearance(): number {
  return BAR_HEIGHT + BAR_GAP * 2 + useSafeAreaInsets().bottom;
}

/**
 * The floating capsule tab bar, the owner's choice for Android as well as Quick view (iPhone keeps its own glass bar):
 * it floats over the content with the selected tab on a soft pill.
 *
 * Pass it to the web layout's `Tabs` as `tabBar={(props) => <FloatingTabBar {...props} action={tabAction} />}`; `action`
 * draws the app's main create action as a circle beside the bar, as iOS 26 does.
 */
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  action,
}: BottomTabBarProps & { action?: TabAction }) {
  const colors = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  useToastClearance(BAR_HEIGHT + BAR_GAP);
  const glass = {
    // Android cannot blur what is behind the bar, so it is solid there.
    backgroundColor: Platform.OS === "web" ? (dark ? "rgba(36,36,38,0.82)" : "rgba(255,255,255,0.86)") : dark ? "#242426" : "#ffffff",
    borderWidth: 0.5,
    borderColor: dark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.06)",
    ...(Platform.OS === "web"
      ? ({
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          boxShadow: dark
            ? "0 8px 28px rgba(0,0,0,0.45)"
            : "0 8px 28px rgba(0,0,0,0.12)",
        } as object)
      : { elevation: 8 }),
  };
  const fadeHeight = BAR_HEIGHT + BAR_GAP * 2 + insets.bottom + 28;
  const routes = state.routes.filter((r) => {
    const o = descriptors[r.key].options as {
      href?: string | null;
      tabBarItemStyle?: { display?: string };
    };
    return o.href !== null && o.tabBarItemStyle?.display !== "none";
  });
  return (
    <>
      {/* The scroll edge under the bar: content fades into the ground, so a row never reads through the capsule. */}
      {Platform.OS === "web" ? (
        <View
          pointerEvents="none"
          style={
            {
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: fadeHeight,
              backgroundImage: `linear-gradient(to bottom, transparent, ${colors.background} 62%)`,
            } as object
          }
        />
      ) : (
        <LinearGradient
          pointerEvents="none"
          colors={[`${colors.background}00`, colors.background]}
          locations={[0, 0.62]}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: fadeHeight }}
        />
      )}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: BAR_GAP + insets.bottom,
          alignItems: "center",
          paddingHorizontal: 20,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            maxWidth: "100%",
          }}
        >
          <View
            accessibilityRole="tablist"
            style={[
              glass,
              {
                flexDirection: "row",
                height: BAR_HEIGHT,
                padding: 4,
                gap: 2,
                flexShrink: 1,
                borderRadius: BAR_HEIGHT / 2,
              },
            ]}
          >
            {routes.map((route) => {
              const { options } = descriptors[route.key];
              const focused = state.routes[state.index]?.key === route.key;
              const tint = focused
                ? (options.tabBarActiveTintColor ?? colors.primary)
                : colors.foreground;
              const label =
                typeof options.tabBarLabel === "string"
                  ? options.tabBarLabel
                  : (options.title ?? route.name);
              const badge = options.tabBarBadge;
              const onPress = () => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              };
              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: focused }}
                  aria-selected={focused}
                  accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                  onPress={onPress}
                  style={{
                    // Icon-only tabs are narrower, so five still fit a small phone.
                    minWidth: options.tabBarShowLabel === false ? 56 : 76,
                    minHeight: 44,
                    paddingHorizontal: options.tabBarShowLabel === false ? 8 : 14,
                    borderRadius: (BAR_HEIGHT - 8) / 2,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 2,
                    backgroundColor: focused
                      ? dark
                        ? "rgba(255,255,255,0.12)"
                        : "rgba(0,0,0,0.06)"
                      : "transparent",
                  }}
                >
                  <View>
                    {options.tabBarIcon?.({ focused, color: tint, size: 24 })}
                    {badge != null ? (
                      <View
                        style={{
                          position: "absolute",
                          top: -4,
                          right: -10,
                          minWidth: 18,
                          height: 18,
                          borderRadius: 9,
                          paddingHorizontal: 5,
                          backgroundColor: colors.destructive,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text
                          style={{
                            color: "#fff",
                            fontSize: 11,
                            fontWeight: "600",
                          }}
                        >
                          {String(badge)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  {options.tabBarShowLabel === false ? null : (
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 11, fontWeight: "600", color: tint }}
                    >
                      {label}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
          {action ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={action.title}
              onPress={() => router.push(action.href)}
              style={[
                glass,
                {
                  width: BAR_HEIGHT,
                  height: BAR_HEIGHT,
                  borderRadius: BAR_HEIGHT / 2,
                  alignItems: "center",
                  justifyContent: "center",
                },
              ]}
            >
              <SymbolView
                name={{ android: action.md, web: action.web } as never}
                tintColor={colors.primary}
                size={26}
              />
            </Pressable>
          ) : null}
        </View>
      </View>
    </>
  );
}

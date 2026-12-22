import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { RoundBubble } from "@/components/chat/RoundBubble";
import { FloatingTabBar } from "@/components/floating-tab-bar";
import { accent, tabs } from "@/lib/tabs";

// iPhone, Android and Quick view share this floating capsule bar by the owner's choice.
export function FloatingTabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: accent, tabBarShowLabel: false }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarAccessibilityLabel: tab.title,
            tabBarIcon: ({ color, size, focused }) =>
              tab.image ? <RoundBubble color={color} size={size} filled={focused} /> : <SymbolView name={{ ios: focused ? tab.sf.selected : tab.sf.default, android: tab.md, web: tab.web }} tintColor={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}

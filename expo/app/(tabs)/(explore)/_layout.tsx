import { Stack } from "expo-router";

import { TabStack } from "@/components/TabStack";

export default function Layout() {
  return (
    <TabStack>
      <Stack.Screen name="explore" options={{ title: "Explore" }} />
      <Stack.Screen name="explore-results" options={{ headerLargeTitleEnabled: false }} />
    </TabStack>
  );
}

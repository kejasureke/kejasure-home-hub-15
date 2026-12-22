import { Stack } from "expo-router";

import { TabStack } from "@/components/TabStack";

export default function Layout() {
  return (
    <TabStack>
      <Stack.Screen name="index" options={{ title: "Explore" }} />
      <Stack.Screen name="results" options={{ headerLargeTitleEnabled: false }} />
    </TabStack>
  );
}

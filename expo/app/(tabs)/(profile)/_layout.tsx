import { Stack } from "expo-router";

import { TabStack } from "@/components/TabStack";

export default function Layout() {
  return (
    <TabStack>
      <Stack.Screen name="profile" options={{ title: "Profile" }} />
    </TabStack>
  );
}

import { Stack } from "expo-router";

import { TabStack } from "@/components/TabStack";

export default function Layout() {
  return (
    <TabStack>
      <Stack.Screen name="chats" options={{ title: "Messages" }} />
    </TabStack>
  );
}

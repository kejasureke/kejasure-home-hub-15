import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { initials } from "@/lib/account";

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <View className="items-center justify-center rounded-full bg-primary/15" style={{ width: size, height: size }}>
      <Text className="text-[15px] font-semibold text-primary">{initials(name)}</Text>
    </View>
  );
}

export function RolePill({ role }: { role: string }) {
  return (
    <View className="rounded-full bg-muted px-stack py-[2px]">
      <Text className="text-[13px] font-semibold text-muted-foreground">{role}</Text>
    </View>
  );
}

import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";

/** A plain list row: label, an optional trailing value, a chevron; the hairline sits between rows only. */
export function Row({
  label,
  value,
  onPress,
  destructive = false,
  last = false,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  destructive?: boolean;
  last?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      className="min-h-[52px] flex-row items-center gap-item active:opacity-70"
      style={{ borderBottomWidth: last ? 0 : hairline, borderBottomColor: colors.border }}
    >
      <Text className={destructive ? "flex-1 text-[17px] text-destructive" : "flex-1 text-[17px]"}>{label}</Text>
      {value ? <Text className="text-[15px] text-muted-foreground">{value}</Text> : null}
      {destructive ? null : <SymbolView {...symbolProps("chevron.right")} tintColor={colors.mutedForeground} size={16} />}
    </Pressable>
  );
}

export function RowSkeleton({ count = 5 }: { count?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="Loading">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="min-h-[64px] flex-row items-center gap-item">
          <View className="h-[44px] w-[44px] rounded-full bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-1/2 rounded-control bg-muted" />
            <View className="h-[12px] w-4/5 rounded-control bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

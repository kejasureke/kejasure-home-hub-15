import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { formatKes } from "@/lib/listings";
import { neighborhoodProfiles } from "@/lib/neighborhoods";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

export default function AreaIntelScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const scoreColor = (score: number) => (score >= 8 ? colors.primary : score >= 6 ? colors.gold : colors.destructive);
  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={neighborhoodProfiles}
      keyExtractor={(item) => item.estate}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
      ListHeaderComponent={<Text className="text-[15px] text-muted-foreground">Should I live here? Full area profiles.</Text>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.estate}, ${item.county} County, safety ${item.safetyRating} out of 10`}
          onPress={() => router.push({ pathname: "/area-intel/[estate]", params: { estate: item.estate } })}
          className="gap-stack bg-card p-inset active:opacity-80"
          style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
        >
          <View className="flex-row items-center gap-item">
            <View className="flex-1">
              <Text className="text-[17px] font-semibold">{item.estate}</Text>
              <Text className="text-[13px] text-muted-foreground">{item.county} County</Text>
            </View>
            <Text className="text-[17px] font-bold" style={{ color: scoreColor(item.safetyRating) }}>
              {item.safetyRating}
            </Text>
            <SymbolView {...symbolProps("chevron.right")} tintColor={colors.mutedForeground} size={16} />
          </View>
          <Text className="text-[13px] text-muted-foreground">
            🏠 From {formatKes(item.avgRent1BR)}/mo • 🔇 {item.noiseLevel} • 🌙 {item.nightlife}
          </Text>
        </Pressable>
      )}
    />
  );
}

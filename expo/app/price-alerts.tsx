import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { formatKes } from "@/lib/listings";
import { clearDrops, markDropsSeen, usePriceDrops } from "@/lib/price-watch";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

export default function PriceAlertsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const drops = usePriceDrops();

  // Opening the list is what reads the alerts; they lose their "New" mark on the way out.
  useFocusEffect(useCallback(() => () => markDropsSeen(), []));

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={drops}
      keyExtractor={(drop) => drop.key}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
      ListHeaderComponent={
        <Text className="pb-stack text-[15px] text-muted-foreground">
          When the price of a home you saved goes down, it shows here. Prices are checked each time you open KejaSure.
        </Text>
      }
      ListEmptyComponent={
        <View className="gap-stack pt-group">
          <Text className="text-center text-[17px] font-semibold">No price drops yet</Text>
          <Text className="text-center text-[15px] text-muted-foreground">Save a home with the heart and we'll watch its price for you.</Text>
          <Button className="mt-stack" onPress={() => router.dismissTo("/")}>
            Browse homes
          </Button>
        </View>
      }
      ListFooterComponent={
        drops.length > 0 ? (
          <Button variant="ghost" onPress={clearDrops}>
            Clear all
          </Button>
        ) : undefined
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, down ${item.percent} percent to ${formatKes(item.newPrice)}`}
          onPress={() => router.push({ pathname: "/listing/[id]", params: { id: item.id } })}
          className="gap-inline bg-card p-inset active:opacity-80"
          style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
        >
          <View className="flex-row items-start gap-stack">
            <Text numberOfLines={2} className="flex-1 text-[15px] font-semibold">
              {item.title}
            </Text>
            <View className="rounded-full bg-primary/15 px-stack py-[2px]">
              <Text className="text-[13px] font-semibold text-primary">↓ {item.percent}%</Text>
            </View>
          </View>
          {item.place ? <Text className="text-[13px] text-muted-foreground">{item.place}</Text> : null}
          <Text className="text-[15px]">
            <Text className="text-[15px] text-muted-foreground line-through">{formatKes(item.oldPrice)}</Text>
            {"  "}
            <Text className="text-[15px] font-semibold text-primary">
              {formatKes(item.newPrice)}
              {item.unit}
            </Text>
          </Text>
          <Text className="text-[13px] text-muted-foreground">
            {item.seen ? "" : "New · "}
            {new Date(item.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
          </Text>
        </Pressable>
      )}
    />
  );
}

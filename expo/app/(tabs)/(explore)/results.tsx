import { Stack, useLocalSearchParams } from "expo-router";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ListingCard } from "@/components/listing/ListingCard";
import { Text } from "@/components/ui/Text";
import { exploreResults } from "@/lib/explore";
import { readable } from "@/lib/layout";
import type { ListingKind } from "@/lib/listings";
import { useSavedIds } from "@/lib/saved";
import { space } from "@/lib/theme";

export default function ExploreResultsScreen() {
  const { kind, filter } = useLocalSearchParams<{ kind: ListingKind; filter: string }>();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const saved = useSavedIds();
  const { label, homes } = exploreResults(kind, filter);

  return (
    <>
      <Stack.Screen options={{ title: label }} />
      <FlatList
        data={homes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ListingCard listing={item} saved={saved.includes(item.id)} />}
        ItemSeparatorComponent={() => <View className="h-group" />}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
        }}
        ListEmptyComponent={
          <Text className="py-pause text-center text-[17px] text-muted-foreground">Nothing listed here right now.</Text>
        }
      />
    </>
  );
}

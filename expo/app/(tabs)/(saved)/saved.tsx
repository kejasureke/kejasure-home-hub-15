import { useRouter } from "expo-router";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ListingCard } from "@/components/listing/ListingCard";
import { EmptyState } from "@/components/native";
import { readable } from "@/lib/layout";
import { useListings, type Listing } from "@/lib/listings";
import { useSavedIds } from "@/lib/saved";
import { space } from "@/lib/theme";

export default function SavedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const saved = useSavedIds();
  const listings = useListings();
  const homes = saved.map((id) => listings.find((l) => l.id === id)).filter((home): home is Listing => home !== undefined);

  if (homes.length === 0) {
    return (
      <EmptyState
        title="No saved homes yet"
        description="Tap the heart on a home to keep it here, even without a signal."
        action={{ label: "Find a home", onPress: () => router.navigate("/") }}
      />
    );
  }

  return (
    <FlatList
      data={homes}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ListingCard listing={item} saved />}
      ItemSeparatorComponent={() => <View className="h-group" />}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: space.stack,
        paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
      }}
    />
  );
}

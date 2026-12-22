import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { relativeTime, setHome } from "@/lib/home-state";
import { readable } from "@/lib/layout";
import { removeSearch, restoreSearch, useSavedSearches, type SavedSearch } from "@/lib/saved-searches";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

export default function SavedSearchesScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const searches = useSavedSearches();

  const run = (search: SavedSearch) => {
    setHome({ segment: search.segment, county: search.county, estate: search.estate });
    router.dismissTo("/");
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={searches}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.stack }}
      ListHeaderComponent={
        searches.length > 0 ? (
          <Text className="pb-stack text-[15px] text-muted-foreground">
            {searches.length === 1 ? "1 saved search" : `${searches.length} saved searches`} on this phone. Tap one to run it on Home.
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        <View className="items-center gap-item pt-pause">
          <SymbolView {...symbolProps("bookmark", { android: "bookmark" })} tintColor={colors.mutedForeground} size={36} />
          <Text className="text-center text-[17px] font-semibold">No saved searches yet</Text>
          <Text className="text-center text-[15px] text-muted-foreground">
            Pick a location on Home, then tap Save in My Searches to keep it here.
          </Text>
          <Button className="mt-stack" onPress={() => router.dismissTo("/")}>
            Go to Home
          </Button>
        </View>
      }
      renderItem={({ item }) => (
        <View
          className="min-h-[68px] flex-row items-center bg-card pl-inset"
          style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Run saved search ${item.label}, ${item.segment}`}
            onPress={() => run(item)}
            className="min-h-[68px] flex-1 justify-center active:opacity-70"
          >
            <Text className="text-[15px] font-semibold">{item.label}</Text>
            <Text className="text-[13px] text-muted-foreground">
              {item.segment} • Saved {relativeTime(item.createdAt)}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove saved search ${item.label}`}
            onPress={() => {
              removeSearch(item.id);
              toast.show({ message: "Search removed", action: { label: "Undo", onPress: () => restoreSearch(item) } });
            }}
            className="min-h-[44px] min-w-[52px] items-center justify-center active:opacity-70"
          >
            <SymbolView {...symbolProps("trash")} tintColor={colors.mutedForeground} size={18} />
          </Pressable>
        </View>
      )}
    />
  );
}

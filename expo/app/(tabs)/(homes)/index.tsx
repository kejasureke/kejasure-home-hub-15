import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ListingCard } from "@/components/listing/ListingCard";
import { SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { searchListings, type ListingKind } from "@/lib/listings";
import { useSavedIds } from "@/lib/saved";
import { space, useThemeColors } from "@/lib/theme";

const kinds: { label: string; value: ListingKind }[] = [
  { label: "Rentals", value: "rental" },
  { label: "Short stays", value: "shortstay" },
  { label: "Business", value: "commercial" },
];

export default function HomesScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const saved = useSavedIds();
  const [kind, setKind] = useState<ListingKind>("rental");
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchListings(kind, query), [kind, query]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ListingCard listing={item} saved={saved.includes(item.id)} />}
        ItemSeparatorComponent={() => <View className="h-group" />}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.stack,
          paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
        }}
        ListHeaderComponent={
          <View className="gap-item pb-group">
            <View className="min-h-[48px] flex-row items-center gap-stack rounded-control bg-muted px-item">
              <SymbolView
                name={{ ios: "magnifyingglass", android: "search", web: "search" }}
                tintColor={colors.mutedForeground}
                size={20}
              />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Estate, area or county"
                placeholderTextColor={colors.mutedForeground}
                accessibilityLabel="Search homes by estate, area or county"
                autoCorrect={false}
                returnKeyType="search"
                clearButtonMode="while-editing"
                className="min-h-[48px] flex-1 text-[17px] text-foreground"
              />
            </View>
            <SegmentedControl options={kinds} value={kind} onChange={setKind} />
          </View>
        }
        ListEmptyComponent={
          <View className="items-center gap-stack py-pause">
            <Text className="text-center text-[17px] font-semibold">No homes match “{query.trim()}”</Text>
            <Text className="text-center text-[15px] text-muted-foreground">Try a nearby estate or the county name.</Text>
          </View>
        }
        ListFooterComponent={
          results.length > 0 ? (
            <Text className="pt-group text-center text-[13px] text-muted-foreground">These are example listings.</Text>
          ) : undefined
        }
      />
    </KeyboardAvoidingView>
  );
}

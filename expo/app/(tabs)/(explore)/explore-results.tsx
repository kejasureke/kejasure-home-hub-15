import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AreaInsights } from "@/components/explore/Parts";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ServiceCard } from "@/components/home/ServiceCard";
import { ListingCard } from "@/components/listing/ListingCard";
import { HeaderActions } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/lib/account";
import { exploreHomes, exploreLabel, exploreProviders, foundLine, hasPick } from "@/lib/explore";
import { clearExplore, currentVisit, endVisit, setExplore, useExplore, type ExploreState } from "@/lib/explore-state";
import { readable } from "@/lib/layout";
import { useListings, type Listing } from "@/lib/listings";
import { neighborhoodProfiles } from "@/lib/neighborhoods";
import type { ServiceProvider } from "@/lib/sample-services";
import { useServices } from "@/lib/services";
import { useSavedIds } from "@/lib/saved";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Item = { key: string; home: Listing } | { key: string; provider: ServiceProvider };
const pickKeys = ["category", "price", "area", "service"] as const satisfies readonly (keyof ExploreState)[];

export default function ExploreResultsScreen() {
  const listings = useListings();
  const providers = useServices();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const saved = useSavedIds();
  const explore = useExplore();
  const { session } = useSession();
  const [visit] = useState(currentVisit);
  const isServices = explore.segment === "Services";

  // Leaving the results starts Explore afresh, as the website's back arrow does.
  useEffect(() => () => endVisit(visit), [visit]);

  const items = useMemo<Item[]>(
    () =>
      isServices
        ? exploreProviders(providers, explore).map((provider) => ({ key: provider.id, provider }))
        : exploreHomes(listings, explore).map((home) => ({ key: home.id, home })),
    [isServices, explore, listings],
  );
  const area = explore.area ? neighborhoodProfiles.find((n) => n.estate === explore.area) : undefined;
  const picks = pickKeys.filter((key) => explore[key]);

  const header = (
    <View className="gap-item pb-inset">
      <View className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-input px-item">
        <SymbolView {...symbolProps("magnifyingglass")} tintColor={colors.mutedForeground} size={16} />
        <TextInput
          value={explore.query}
          onChangeText={(query) => setExplore({ query })}
          autoFocus={focus === "1"}
          placeholder={isServices ? "Search providers, category, area..." : "Search by name, estate, or landmark..."}
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Search"
          returnKeyType="search"
          autoCorrect={false}
          className="min-h-[44px] flex-1 text-[15px] text-foreground"
        />
        {explore.query ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setExplore({ query: "" })}
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
          >
            <SymbolView {...symbolProps("xmark.circle.fill")} tintColor={colors.mutedForeground} size={16} />
          </Pressable>
        ) : null}
      </View>
      {picks.length > 0 ? (
        <View className="flex-row flex-wrap gap-stack">
          {picks.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${explore[key]}`}
              onPress={() => setExplore({ [key]: "" })}
              className="min-h-[44px] justify-center active:opacity-70"
            >
              <View className="flex-row items-center gap-inline rounded-full bg-primary px-item py-stack">
                <Text className="text-[15px] font-semibold text-primary-foreground">{explore[key]}</Text>
                <SymbolView {...symbolProps("xmark")} tintColor={colors.primaryForeground} size={12} />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text className="text-[15px] text-muted-foreground">
        {explore.segment} · {foundLine(items.length, isServices)}
      </Text>
      {area ? <AreaInsights area={area} /> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: exploreLabel(explore) }} />
      <HeaderActions
        actions={[{ label: "Quick filters", icon: "slider.horizontal.3", onPress: () => router.push({ pathname: "/explore-filters", params: { from: "results" } }) }]}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) =>
          "home" in item ? <ListingCard listing={item.home} saved={saved.includes(item.home.id)} /> : <ServiceCard provider={item.provider} signedIn={session !== null} />
        }
        ItemSeparatorComponent={() => <View className={isServices ? "h-item" : "h-group"} />}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.stack,
          paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View className="items-center gap-stack py-pause">
            <Text className="text-center text-[17px] font-semibold">{isServices ? "No providers found" : "No properties found"}</Text>
            <Text className="text-center text-[15px] text-muted-foreground">Try a different category or search term</Text>
            {hasPick(explore) || explore.query ? (
              <Button variant="tinted" className="mt-item" onPress={clearExplore}>
                Clear all
              </Button>
            ) : null}
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}

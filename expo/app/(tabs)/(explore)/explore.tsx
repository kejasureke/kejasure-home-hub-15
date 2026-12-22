import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/Chip";
import { AreaCard, Heading, Tile } from "@/components/explore/Parts";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ServiceCard } from "@/components/home/ServiceCard";
import { HeaderActions } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/lib/account";
import { categoriesFor, categoryHeading, exploreServiceCategories, inExploreSegment, priceRangesFor } from "@/lib/explore";
import { beginVisit, getExplore, setExplore, useExplore, type ExploreState } from "@/lib/explore-state";
import { segments } from "@/lib/home-state";
import { readable, READABLE_WIDTH, useColumns } from "@/lib/layout";
import { useListings } from "@/lib/listings";
import { neighborhoodProfiles } from "@/lib/neighborhoods";
import { useServices } from "@/lib/services";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

const countOf = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export default function ExploreScreen() {
  const listings = useListings();
  const providers = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { segment } = useExplore();
  const { session } = useSession();
  const isServices = segment === "Services";
  const inSegment = useMemo(() => listings.filter((l) => inExploreSegment(l, segment)), [segment, listings]);
  const topRated = useMemo(() => [...providers].sort((a, b) => b.rating - a.rating).slice(0, 4), [providers]);
  const grid = useColumns(150);
  const columns = Math.max(2, Math.min(grid.columns, 4));
  const inner = Math.min(grid.width * grid.columns + space.item * (grid.columns - 1), READABLE_WIDTH - space.margin * 2);
  const tileWidth = (inner - space.item * (columns - 1)) / columns;

  const open = useCallback(
    (pick: Partial<ExploreState>, focus = false) => {
      setExplore({ ...pick, openResults: false });
      beginVisit();
      router.push(focus ? { pathname: "/explore-results", params: { focus: "1" } } : "/explore-results");
    },
    [router],
  );

  // Quick filters picked from here show their results as soon as the sheet closes.
  useFocusEffect(
    useCallback(() => {
      if (getExplore().openResults) open({});
    }, [open]),
  );

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingTop: space.stack,
        paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
      }}
    >
      <HeaderActions
        actions={[{ label: "Quick filters", icon: "slider.horizontal.3", onPress: () => router.push({ pathname: "/explore-filters", params: { from: "explore" } }) }]}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
        {segments.map((seg) => (
          <Chip key={seg} label={seg} selected={segment === seg} onPress={() => setExplore({ segment: seg })} />
        ))}
      </ScrollView>

      <View style={{ ...readable, paddingHorizontal: space.margin }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isServices ? "Search providers, category, area" : "Search by name, estate, or landmark"}
          onPress={() => open({}, true)}
          className="mt-item min-h-[44px] flex-row items-center gap-stack rounded-control bg-input px-item active:opacity-70"
        >
          <SymbolView {...symbolProps("magnifyingglass")} tintColor={colors.mutedForeground} size={16} />
          <Text className="flex-1 text-[15px] text-muted-foreground" numberOfLines={1}>
            {isServices ? "Search providers, category, area..." : "Search by name, estate, or landmark..."}
          </Text>
        </Pressable>

        {isServices ? (
          <>
            <View className="gap-item pt-group">
              <Heading>Service Categories</Heading>
              <View className="flex-row flex-wrap gap-item">
                {exploreServiceCategories.map((cat) => (
                  <Tile
                    key={cat.label}
                    label={cat.label}
                    icon={cat.icon}
                    width={tileWidth}
                    count={countOf(providers.filter((s) => s.category === cat.label).length, "provider")}
                    onPress={() => open({ service: cat.label })}
                  />
                ))}
              </View>
            </View>
            <View className="gap-item pt-group">
              <Heading>Top Rated</Heading>
              {topRated.map((provider) => (
                <ServiceCard key={provider.id} provider={provider} signedIn={session !== null} />
              ))}
            </View>
          </>
        ) : (
          <>
            <View className="gap-item pt-group">
              <Heading>{categoryHeading(segment)}</Heading>
              <View className="flex-row flex-wrap gap-item">
                {categoriesFor(segment).map((cat) => (
                  <Tile
                    key={cat.label}
                    label={cat.label}
                    icon={cat.icon}
                    width={tileWidth}
                    count={countOf(inSegment.filter(cat.test).length, "listing")}
                    onPress={() => open({ category: cat.label })}
                  />
                ))}
              </View>
            </View>
            <View className="gap-item pt-group">
              <Heading>By Budget</Heading>
              <View className="flex-row flex-wrap gap-item">
                {priceRangesFor(segment).map((range) => (
                  <Tile
                    key={range.label}
                    label={range.label}
                    width={tileWidth}
                    count={countOf(inSegment.filter((l) => l.price >= range.min && l.price < range.max).length, "listing")}
                    onPress={() => open({ price: range.label })}
                  />
                ))}
              </View>
            </View>
            <View className="gap-item pt-group">
              <Heading>By Neighborhood</Heading>
              {neighborhoodProfiles.map((area) => (
                <AreaCard
                  key={area.estate}
                  area={area}
                  listingCount={inSegment.filter((l) => l.estate === area.estate).length}
                  onPress={() => open({ area: area.estate })}
                />
              ))}
            </View>
          </>
        )}
        <Text className="pt-group text-center text-[13px] text-muted-foreground">These are example listings.</Text>
      </View>
    </ScrollView>
  );
}

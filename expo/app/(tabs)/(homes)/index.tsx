import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryTile, Chip } from "@/components/Chip";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { HomeHeader, type HuntMode } from "@/components/home/HomeHeader";
import { Rail, RailHome, RailService, SectionTitle, ServiceCard } from "@/components/home/Rails";
import { ListingCard } from "@/components/listing/ListingCard";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/lib/account";
import { getMyProfile } from "@/lib/api.gen";
import { businessCategories, feedListings, feedServices, OTHER_SERVICES, otherSubServices, serviceCategories, type ServiceSort } from "@/lib/home-feed";
import { defaultFilters, relativeTime, segments, setHome, useHome } from "@/lib/home-state";
import { readable } from "@/lib/layout";
import { listings, type Listing } from "@/lib/listings";
import { sampleServices, type ServiceProvider } from "@/lib/sample-services";
import { useSavedIds } from "@/lib/saved";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Item = { key: string; home: Listing } | { key: string; provider: ServiceProvider };

const sorts: { value: ServiceSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "rating", label: "Top Rated" },
  { value: "reviews", label: "Most Reviews" },
];

export default function HomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const saved = useSavedIds();
  const home = useHome();
  const { session } = useSession();
  const signedIn = session !== null;
  const [firstName, setFirstName] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [commCategory, setCommCategory] = useState("All");
  const [huntMode, setHuntMode] = useState<HuntMode>("all");
  const [serviceCategory, setServiceCategory] = useState("All");
  const [otherFilter, setOtherFilter] = useState("All");
  const [serviceSort, setServiceSort] = useState<ServiceSort>("featured");
  const { segment, county, estate, filters, campus } = home;

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) {
        setFirstName(null);
        return;
      }
      getMyProfile()
        .then((profile) => setFirstName(profile.fullName?.trim().split(/\s+/)[0] || null))
        .catch(() => undefined);
    }, [signedIn]),
  );

  const homes = useMemo(
    () => feedListings(listings, { segment, county, estate, search: query, filters, commCategory, huntMode, campus }),
    [segment, county, estate, query, filters, commCategory, huntMode, campus],
  );
  const services = useMemo(() => feedServices(sampleServices, serviceCategory, otherFilter, serviceSort), [serviceCategory, otherFilter, serviceSort]);
  const isServices = segment === "Services";
  const items: Item[] = isServices ? services.map((provider) => ({ key: provider.id, provider })) : homes.map((h) => ({ key: h.id, home: h }));
  const browsing = !query && !county;
  const recents = home.recentIds
    .map((r) => ({ at: r.at, home: listings.find((l) => l.id === r.id) }))
    .filter((r): r is { at: number; home: Listing } => r.home !== undefined)
    .slice(0, 5);
  const featured = homes.filter((h) => h.featured).slice(0, 3);
  const allTitle =
    segment === "Short Stays" ? "All Short Stays" : segment === "Corporate Stay" ? "All Corporate & Expat Listings" : segment === "Business Spaces" ? "All Business Spaces" : "All Rentals";

  const clearAll = () => {
    setQuery("");
    setCommCategory("All");
    setHome({ county: "", estate: "", filters: defaultFilters });
  };

  const header = (
    <View className="gap-group pb-item">
      <View>
        <HomeHeader
          firstName={firstName}
          query={query}
          onQuery={setQuery}
          commCategory={commCategory}
          onCommCategory={setCommCategory}
          huntMode={huntMode}
          onHuntMode={setHuntMode}
        />
        <View className="mx-margin mt-item flex-row gap-inline rounded-control bg-muted p-inline" accessibilityRole="tablist">
          {segments.map((seg) => (
            <Pressable
              key={seg}
              accessibilityRole="tab"
              accessibilityLabel={seg}
              accessibilityState={{ selected: segment === seg }}
              onPress={() => {
                setHome({ segment: seg });
                if (seg !== "Business Spaces") setCommCategory("All");
              }}
              className={cn("min-h-[44px] flex-1 items-center justify-center rounded-control px-[2px] active:opacity-70", segment === seg ? "bg-card" : "")}
            >
              <Text className={cn("text-center text-[13px] font-semibold leading-4", segment === seg ? "text-foreground" : "text-muted-foreground")}>
                {seg.replace(" ", "\n")}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {segment === "Business Spaces" ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
          {businessCategories.map((cat) => (
            <CategoryTile key={cat.value} icon={cat.icon} label={cat.label} selected={commCategory === cat.value} onPress={() => setCommCategory(cat.value)} />
          ))}
        </ScrollView>
      ) : null}

      {isServices ? (
        <View className="gap-item">
          <SectionTitle>Popular Services</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
            {serviceCategories.map((cat) => (
              <CategoryTile
                key={cat.value}
                icon={cat.icon}
                label={cat.label}
                selected={serviceCategory === cat.value}
                onPress={() => {
                  setServiceCategory(cat.value);
                  setOtherFilter("All");
                }}
              />
            ))}
          </ScrollView>
          {serviceCategory === OTHER_SERVICES ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
              {otherSubServices.map((s) => (
                <Chip key={s.value} label={`${s.icon} ${s.value}`} selected={otherFilter === s.value} onPress={() => setOtherFilter(s.value)} />
              ))}
            </ScrollView>
          ) : null}
          <View className="flex-row flex-wrap items-center gap-stack px-margin">
            <Text className="text-[13px] font-medium text-muted-foreground">Sort:</Text>
            {sorts.map((opt) => (
              <Chip key={opt.value} label={opt.label} selected={serviceSort === opt.value} onPress={() => setServiceSort(opt.value)} />
            ))}
          </View>
        </View>
      ) : (
        <>
          <Text className="px-margin text-[15px] text-muted-foreground">
            {homes.length} {segment === "Short Stays" ? "stays" : "properties"} found
          </Text>
          {browsing && recents.length > 0 ? (
            <Rail title="Recently Viewed">
              {recents.map((r) => (
                <RailHome key={r.home.id} home={r.home} note={`🕒 ${relativeTime(r.at)}`} />
              ))}
            </Rail>
          ) : null}
          {browsing ? (
            <Rail title="✨ Recommended for You">
              {listings
                .filter((p) => p.verified && (p.rating ?? 0) >= 4.5)
                .slice(0, 4)
                .map((p) => (
                  <RailHome key={p.id} home={p} wide badge={`⭐ ${p.rating}`} />
                ))}
            </Rail>
          ) : null}
          {browsing ? (
            <Rail title="Nearby Rentals">
              {listings
                .filter((p) => p.type === "rental" && p.county === "Nairobi")
                .slice(0, 4)
                .map((p) => (
                  <RailHome key={p.id} home={p} />
                ))}
            </Rail>
          ) : null}
          {browsing ? (
            <Rail title="Nearby Services">
              {sampleServices.slice(0, 4).map((sp) => (
                <RailService key={sp.id} provider={sp} />
              ))}
            </Rail>
          ) : null}
          {featured.length > 0 ? (
            <View className="gap-item">
              <SectionTitle>{segment === "Short Stays" ? "⭐ Top-Rated Stays" : "⭐ Featured Properties"}</SectionTitle>
              <View className="gap-group px-margin">
                {featured.map((h) => (
                  <ListingCard key={`featured-${h.id}`} listing={h} saved={saved.includes(h.id)} />
                ))}
              </View>
            </View>
          ) : null}
          {homes.length > 0 ? <SectionTitle>{allTitle}</SectionTitle> : null}
        </>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {/* The signboard green runs up under the status bar. */}
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.board, zIndex: 1 }} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <View className="px-margin" style={readable}>
            {"home" in item ? <ListingCard listing={item.home} saved={saved.includes(item.home.id)} /> : <ServiceCard provider={item.provider} />}
          </View>
        )}
        ItemSeparatorComponent={() => <View className={isServices ? "h-item" : "h-group"} />}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0) }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isServices ? (
            <View className="items-center gap-stack px-margin py-pause">
              <Text className="text-[28px] leading-[36px]">📦</Text>
              <Text className="text-center text-[17px] font-semibold">No providers here yet</Text>
              <Text className="text-center text-[15px] text-muted-foreground">Check back soon — new providers join every week.</Text>
            </View>
          ) : (
            <View className="items-center gap-stack px-margin py-pause">
              <Text className="text-center text-[17px] font-semibold">No matches found</Text>
              <Text className="text-center text-[15px] text-muted-foreground">Try broadening your search or clearing filters</Text>
              <Button className="mt-item" onPress={clearAll}>
                Clear all filters
              </Button>
            </View>
          )
        }
        ListFooterComponent={
          items.length > 0 ? <Text className="pt-group text-center text-[13px] text-muted-foreground">These are example listings.</Text> : undefined
        }
      />
    </KeyboardAvoidingView>
  );
}

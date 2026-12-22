import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/Chip";
import { MapCanvas, mapAvailable } from "@/components/map/MapCanvas";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { formatKes, useListings, photoSource, placeLabel } from "@/lib/listings";
import { mapFilters, mapPins, type MapFilter, type MapPin } from "@/lib/map-pins";
import { allowLocation } from "@/lib/location";
import { useServices } from "@/lib/services";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

/** One place from the map: a home opens its page; a provider shows who they are. */
function PlaceCard({ pin }: { pin: MapPin }) {
  const router = useRouter();
  const colors = useThemeColors();
  const frame = { borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border };
  if (pin.home) {
    const home = pin.home;
    const unit = home.priceUnit === "/night" ? "/night" : "/month";
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${home.title}, ${formatKes(home.price)}${unit}`}
        onPress={() => router.push({ pathname: "/listing/[id]", params: { id: home.id } })}
        className="min-h-[72px] flex-row items-center gap-item bg-card p-item active:opacity-80"
        style={frame}
      >
        <Image source={photoSource(home.images[0])} contentFit="cover" style={{ width: 64, height: 64, borderRadius: radius.control }} />
        <View className="flex-1 gap-[2px]">
          <Text numberOfLines={1} className="text-[17px] font-semibold">
            {home.title}
          </Text>
          <Text className="text-[15px] font-bold text-primary">
            {formatKes(home.price)}
            <Text className="text-[13px] font-normal text-muted-foreground">{unit}</Text>
          </Text>
          <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
            {placeLabel(home)} · {home.bedrooms === 0 ? "Studio" : `${home.bedrooms} BR`}
            {home.verified ? " · Verified" : ""}
          </Text>
        </View>
        <SymbolView {...symbolProps("chevron.right")} tintColor={colors.mutedForeground} size={16} />
      </Pressable>
    );
  }
  const provider = pin.provider;
  if (!provider) return null;
  return (
    <View accessible accessibilityLabel={`${provider.name}, ${provider.category}, ${provider.reviews > 0 ? `rated ${provider.rating}` : "new on KejaSure"}`} className="min-h-[72px] flex-row items-center gap-item bg-card p-item" style={frame}>
      <View className="h-[48px] w-[48px] items-center justify-center rounded-control bg-muted">
        <Text className="text-[22px] leading-[30px]">{provider.avatar}</Text>
      </View>
      <View className="flex-1 gap-[2px]">
        <Text numberOfLines={1} className="text-[17px] font-semibold">
          {provider.name}
        </Text>
        <Text className="text-[15px] text-muted-foreground">{provider.category}</Text>
        <Text className="text-[13px] text-muted-foreground">
          {provider.reviews > 0 ? `⭐ ${provider.rating} (${provider.reviews})` : "New on KejaSure"}
        </Text>
      </View>
    </View>
  );
}

export default function MapScreen() {
  const listings = useListings();
  const providers = useServices();
  const toast = useToast();
  const [showMe, setShowMe] = useState(false);
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  // On iPhone the header floats over the screen, so the filter row starts beneath it.
  const headerHeight = useHeaderHeight();
  const [filter, setFilter] = useState<MapFilter>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pins = useMemo(() => mapPins(listings, providers, filter), [filter, listings, providers]);
  const selected = pins.find((pin) => pin.id === selectedId);

  const filters = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
      {mapFilters.map((value) => (
        <Chip
          key={value}
          label={value}
          selected={filter === value}
          onPress={() => {
            setFilter(value);
            setSelectedId(null);
          }}
        />
      ))}
    </ScrollView>
  );

  if (!mapAvailable) {
    return (
      <FlatList
        style={{ flex: 1, backgroundColor: colors.background }}
        data={pins}
        keyExtractor={(pin) => pin.id}
        renderItem={({ item }) => (
          <View className="px-margin" style={readable}>
            <PlaceCard pin={item} />
          </View>
        )}
        ItemSeparatorComponent={() => <View className="h-item" />}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingTop: space.item, paddingBottom: insets.bottom + space.group }}
        ListHeaderComponent={
          <View className="gap-item pb-item">
            {filters}
            <Text className="px-margin text-[15px] text-muted-foreground">The map can't be shown here yet. The same places are listed below.</Text>
          </View>
        }
        ListEmptyComponent={<Text className="px-margin py-pause text-center text-[15px] text-muted-foreground">No places to show for this filter.</Text>}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View className="pb-stack" style={{ paddingTop: (Platform.OS === "ios" ? headerHeight : 0) + space.stack }}>
        {filters}
      </View>
      <View className="flex-1">
        <MapCanvas pins={pins} onSelect={setSelectedId} showMe={showMe} />
        {showMe ? null : (
          <View style={{ position: "absolute", right: space.margin, top: space.item }}>
            <Button
              variant="default"
              accessibilityLabel="Show my location"
              onPress={() => {
                void allowLocation().then((refused) => {
                  if (refused) toast.show({ message: refused });
                  else setShowMe(true);
                });
              }}
            >
              My location
            </Button>
          </View>
        )}
        {selected ? (
          <View style={{ position: "absolute", left: space.margin, right: space.margin, bottom: insets.bottom + space.item }}>
            <View style={readable}>
              <PlaceCard pin={selected} />
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

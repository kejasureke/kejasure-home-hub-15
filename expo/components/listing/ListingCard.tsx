import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { tick } from "@/lib/haptics";
import { formatKes, photoSource, placeLabel, priceUnitLabel, type Listing } from "@/lib/listings";
import { setSaved } from "@/lib/saved";
import { hairline, radius, useThemeColors } from "@/lib/theme";

/** The white price plate every photo carries, on the list and on the home's own page. */
export function PricePlate({ listing, large }: { listing: Listing; large?: boolean }) {
  const colors = useThemeColors();
  return (
    <View
      className="flex-row items-baseline gap-inline self-start rounded-control px-item py-stack"
      style={{ backgroundColor: colors.plate }}
    >
      <Text
        className={large ? "text-[22px] font-extrabold" : "text-[17px] font-extrabold"}
        style={{ color: colors.plateInk, fontVariant: ["tabular-nums"], letterSpacing: -0.3 }}
      >
        {formatKes(listing.price)}
      </Text>
      <Text className="text-[13px] font-medium" style={{ color: colors.plateInk }}>
        {priceUnitLabel(listing.priceUnit)}
      </Text>
    </View>
  );
}

export function SaveButton({ listing, saved }: { listing: Listing; saved: boolean }) {
  const colors = useThemeColors();
  const toast = useToast();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? `Remove ${listing.title} from saved homes` : `Save ${listing.title}`}
      accessibilityState={{ selected: saved }}
      onPress={() => {
        tick();
        setSaved(listing.id, !saved);
        if (saved) {
          toast.show({ message: "Removed from saved", action: { label: "Undo", onPress: () => setSaved(listing.id, true) } });
        }
      }}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-70"
      style={{ backgroundColor: colors.plate }}
    >
      <SymbolView
        name={saved ? { ios: "heart.fill", android: "favorite", web: "favorite" } : { ios: "heart", android: "favorite_border", web: "favorite_border" }}
        tintColor={saved ? colors.destructive : colors.plateInk}
        size={22}
      />
    </Pressable>
  );
}

export function ListingCard({ listing, saved }: { listing: Listing; saved: boolean }) {
  const colors = useThemeColors();
  const rooms =
    listing.type === "commercial"
      ? (listing.size ?? "Business premises")
      : `${listing.bedrooms === 0 ? "Studio" : `${listing.bedrooms} bed`}, ${listing.bathrooms} bath`;
  return (
    <View>
      <ZoomLink
        href={{ pathname: "/listing/[id]", params: { id: listing.id } }}
        accessibilityLabel={`${listing.title}, ${formatKes(listing.price)} ${priceUnitLabel(listing.priceUnit)}, ${placeLabel(listing)}`}
      >
        <View
          className="overflow-hidden bg-muted"
          style={{ aspectRatio: 4 / 3, borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
        >
          <Image source={photoSource(listing.images[0])} contentFit="cover" transition={200} style={{ flex: 1 }} />
          <View className="absolute bottom-item left-item">
            <PricePlate listing={listing} />
          </View>
        </View>
        <View className="gap-inline px-inline pt-item">
          <Text className="text-[17px] font-semibold leading-[22px]" numberOfLines={2}>
            {listing.title}
          </Text>
          <Text className="text-[15px] leading-5 text-muted-foreground">{placeLabel(listing)}</Text>
          <View className="flex-row flex-wrap items-center gap-item pt-inline">
            <Text className="text-[13px] text-muted-foreground">{rooms}</Text>
            {listing.verified ? (
              <View className="flex-row items-center gap-inline">
                <SymbolView
                  name={{ ios: "checkmark.seal.fill", android: "verified", web: "verified" }}
                  tintColor={colors.primary}
                  size={16}
                />
                <Text className="text-[13px] font-semibold text-primary">Verified</Text>
              </View>
            ) : null}
            {listing.featured ? (
              <Text className="text-[13px] font-semibold" style={{ color: colors.gold }}>
                Featured
              </Text>
            ) : null}
          </View>
        </View>
      </ZoomLink>
      <View className="absolute right-item top-item">
        <SaveButton listing={listing} saved={saved} />
      </View>
    </View>
  );
}

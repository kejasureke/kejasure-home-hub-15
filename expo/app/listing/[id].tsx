import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { SymbolView } from "expo-symbols";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PricePlate, SaveButton } from "@/components/listing/ListingCard";
import { EmptyState } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { readable } from "@/lib/layout";
import { addRecentHome } from "@/lib/home-state";
import { homeRequestCopy, unlockLine } from "@/lib/bookings";
import { formatKes, photoSource, placeLabel, useListing } from "@/lib/listings";
import { useSavedIds } from "@/lib/saved";
import { hairline, space, useThemeColors } from "@/lib/theme";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-h-[52px] flex-row items-center justify-between gap-item">
      <Text className="text-[15px] text-muted-foreground">{label}</Text>
      <Text className="flex-1 text-right text-[17px] font-medium">{value}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-item pt-group">
      <Text accessibilityRole="header" className="text-[22px] font-bold">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const saved = useSavedIds();
  const router = useRouter();
  const listing = useListing(id);

  // Opening a home puts it on the Home screen's Recently Viewed rail.
  useEffect(() => {
    if (listing) addRecentHome(listing.id);
  }, [listing]);

  if (!listing) {
    return (
      <View className="flex-1 bg-background">
        <ZoomTarget />
        <EmptyState title="This home is no longer listed" description="It may have been taken or removed." />
      </View>
    );
  }

  const heroHeight = Math.min(width * 0.8, 460);
  const facts: { label: string; value: string }[] = [];
  if (listing.type !== "commercial") {
    facts.push({ label: "Bedrooms", value: listing.bedrooms === 0 ? "Studio" : String(listing.bedrooms) });
    facts.push({ label: "Bathrooms", value: String(listing.bathrooms) });
  }
  if (listing.size) facts.push({ label: "Size", value: listing.size });
  if (listing.deposit) facts.push({ label: "Deposit", value: formatKes(listing.deposit) });
  if (listing.furnished !== undefined) facts.push({ label: "Furnished", value: listing.furnished ? "Yes" : "No" });
  if (listing.petFriendly !== undefined) facts.push({ label: "Pets", value: listing.petFriendly ? "Allowed" : "Not allowed" });

  const copy = homeRequestCopy(listing);

  return (
    <View className="flex-1 bg-background">
    <ScrollView
      className="flex-1"
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: space.group }}
    >
      <ZoomTarget style={{ height: heroHeight, backgroundColor: colors.muted }}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} accessibilityLabel={`Photos of ${listing.title}`}>
          {listing.images.map((name, index) => (
            <Image
              key={name}
              source={photoSource(name)}
              contentFit="cover"
              accessibilityLabel={`Photo ${index + 1} of ${listing.images.length}`}
              style={{ width, height: heroHeight }}
            />
          ))}
        </ScrollView>
        <View className="absolute bottom-item left-margin">
          <PricePlate listing={listing} large />
        </View>
        <View className="absolute bottom-item right-margin">
          <SaveButton listing={listing} saved={saved.includes(listing.id)} />
        </View>
      </ZoomTarget>

      <View style={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.margin }}>
        <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px]" style={{ letterSpacing: -0.4 }}>
          {listing.title}
        </Text>
        <Text className="pt-stack text-[17px] text-muted-foreground">{placeLabel(listing)}</Text>
        {listing.verified ? (
          <View className="flex-row items-center gap-inline pt-item">
            <SymbolView name={{ ios: "checkmark.seal.fill", android: "verified", web: "verified" }} tintColor={colors.primary} size={18} />
            <Text className="text-[15px] font-semibold text-primary">Verified by KejaSure</Text>
          </View>
        ) : null}

        <Text className="pt-group text-[17px] leading-[24px]">{listing.description}</Text>

        {facts.length > 0 ? (
          <Section title="The details">
            <View>
              {facts.map((fact, index) => (
                <View key={fact.label} style={index > 0 ? { borderTopWidth: hairline, borderTopColor: colors.border } : undefined}>
                  <Fact label={fact.label} value={fact.value} />
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        {listing.amenities.length > 0 ? (
          <Section title="What it has">
            <View className="flex-row flex-wrap gap-stack">
              {listing.amenities.map((amenity) => (
                <View key={amenity} className="rounded-control bg-muted px-item py-stack">
                  <Text className="text-[15px]">{amenity}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        {listing.nearbyLandmarks.length > 0 ? (
          <Section title="Nearby">
            <View className="gap-stack">
              {listing.nearbyLandmarks.map((landmark) => (
                <View key={landmark} className="flex-row items-center gap-stack">
                  <SymbolView name={{ ios: "mappin", android: "location_on", web: "location_on" }} tintColor={colors.mutedForeground} size={18} />
                  <Text className="flex-1 text-[17px]">{landmark}</Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        {listing.stayRules && listing.stayRules.length > 0 ? (
          <Section title="House rules">
            <View className="gap-stack">
              {listing.stayRules.map((rule) => (
                <Text key={rule} className="text-[17px]">
                  {rule}
                </Text>
              ))}
            </View>
          </Section>
        ) : null}

        <Text className="pt-group text-[15px] leading-5 text-muted-foreground">
          KejaSure does not collect rent or deposits. Never pay before you have viewed the home.
        </Text>
      </View>
    </ScrollView>
      <View
        className="gap-inline bg-background px-margin pt-item"
        style={{ paddingBottom: insets.bottom + space.item, borderTopWidth: hairline, borderTopColor: colors.border }}
      >
        <View style={readable} className="gap-inline">
          <Button
            disabled={!listing.available}
            accessibilityState={{ disabled: !listing.available }}
            className={listing.available ? "" : "bg-muted"}
            onPress={() => router.push({ pathname: "/request/[id]", params: { id: listing.id } })}
          >
            {listing.available ? copy.cta : "Taken"}
          </Button>
          <Text className="text-center text-[13px] text-muted-foreground">
            {listing.available ? unlockLine(copy) : "The landlord found a tenant. Requests are closed."}
          </Text>
        </View>
      </View>
    </View>
  );
}

import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/Chip";
import { Toggle } from "@/components/native";
import { Row } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { defaultFilters, NO_MAX_PRICE, NO_MAX_SQFT, setHome, useHome, type Filters } from "@/lib/home-state";
import { readable } from "@/lib/layout";
import { hairline, space, useThemeColors } from "@/lib/theme";

const residentialAmenities = [
  "WiFi (Safaricom)", "WiFi (Airtel/Faiba)", "Fiber Internet", "Starlink", "24hr Security Guard", "CCTV", "Electric Fence", "Alarm System",
  "Parking", "Swimming Pool", "Gym", "Elevator", "Backup Generator", "Solar Panels", "Borehole", "Water Tank", "Balcony", "Garden", "AC",
  "Hot Shower", "Servant Quarter", "Rooftop Terrace", "Playground", "Pet Area", "Wheelchair Access",
];
const commercialAmenities = [
  "Fiber Internet", "AC/HVAC", "Parking", "CCTV", "Elevator", "Backup Generator", "3-Phase Power", "Loading Bay", "Street Frontage",
  "Signage Space", "Warehouse Space", "Truck Access", "Roller Shutter", "High Ceiling", "Meeting Room", "Reception Area", "Kitchen",
  "24hr Access", "Wheelchair Access", "Perimeter Wall", "Night Watchman", "Water Supply", "Solar Panels",
];
const commercialTypes = [
  { value: "shop", label: "🏪 Shop / Retail" },
  { value: "office", label: "🏢 Office" },
  { value: "godown", label: "🏭 Godown / Warehouse" },
  { value: "showroom", label: "🏬 Showroom" },
  { value: "clinic", label: "🏥 Clinic / Medical" },
  { value: "hotel", label: "🏨 Hotel / Lodge" },
  { value: "restaurant", label: "🍽️ Restaurant / Eatery" },
  { value: "salon", label: "💇 Salon / Barbershop" },
  { value: "pharmacy", label: "💊 Pharmacy" },
  { value: "gym", label: "🏋️ Gym / Fitness" },
  { value: "school", label: "🏫 School / Academy" },
  { value: "church", label: "⛪ Church / Worship" },
  { value: "petrol_station", label: "⛽ Petrol Station" },
  { value: "bar", label: "🍺 Bar / Pub" },
  { value: "club", label: "🎵 Club / Lounge" },
  { value: "supermarket", label: "🛒 Supermarket" },
  { value: "hardware", label: "🔧 Hardware Store" },
  { value: "garage", label: "🔩 Garage / Workshop" },
  { value: "studio", label: "🎨 Studio Space" },
  { value: "coworking", label: "💻 Co-Working" },
];
const sortOptions = [
  { value: "featured", label: "Featured First" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
  { value: "rating", label: "Highest Rated" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-item pt-group">
      <Text accessibilityRole="header" className="text-[20px] font-bold">
        {title}
      </Text>
      {children}
    </View>
  );
}

function NumberField({ label, value, placeholder, onChange }: { label: string; value: number; placeholder: string; onChange: (n: number) => void }) {
  return (
    <View className="flex-1 gap-inline">
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
      <Input
        value={value ? String(value) : ""}
        onChangeText={(text) => onChange(Number(text.replace(/\D/g, "")) || 0)}
        placeholder={placeholder}
        accessibilityLabel={label}
        keyboardType="number-pad"
      />
    </View>
  );
}

export default function FiltersScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const home = useHome();
  const [local, setLocal] = useState<Filters>(home.filters);
  const isCommercial = home.segment === "Business Spaces";
  const isServices = home.segment === "Services";
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group }}
      >
        <View className="flex-row items-center gap-item">
          <Text className="flex-1 text-[15px] text-muted-foreground">
            Refining <Text className="text-[15px] font-semibold">{home.segment}</Text>. Switch category from the tabs above or in Explore.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLocal(defaultFilters);
              setHome({ county: "", estate: "" });
            }}
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
          >
            <Text className="text-[17px] font-semibold text-primary">Reset</Text>
          </Pressable>
        </View>

        <Section title="Location">
          <Row
            label={home.estate ? `${home.estate}, ${home.county}` : home.county || "All Kenya"}
            value={home.county ? "Change" : "Choose"}
            last
            onPress={() => router.push("/location")}
          />
        </Section>

        {isCommercial ? (
          <Section title="Space Type">
            <View className="flex-row flex-wrap gap-x-stack">
              {commercialTypes.map((opt) => (
                <Chip
                  key={opt.value}
                  label={opt.label}
                  selected={local.commercialTypes.includes(opt.value)}
                  onPress={() => setLocal((f) => ({ ...f, commercialTypes: toggle(f.commercialTypes, opt.value) }))}
                />
              ))}
            </View>
          </Section>
        ) : null}

        {isCommercial ? (
          <Section title="Size Range (sqft)">
            <View className="flex-row gap-item">
              <NumberField label="Min sqft" value={local.minSqft} placeholder="0" onChange={(n) => setLocal((f) => ({ ...f, minSqft: n }))} />
              <NumberField
                label="Max sqft"
                value={local.maxSqft >= NO_MAX_SQFT ? 0 : local.maxSqft}
                placeholder="No limit"
                onChange={(n) => setLocal((f) => ({ ...f, maxSqft: n || NO_MAX_SQFT }))}
              />
            </View>
          </Section>
        ) : null}

        {!isServices ? (
          <Section title="Sort By">
            <View className="flex-row flex-wrap gap-x-stack">
              {sortOptions.map((opt) => (
                <Chip key={opt.value} label={opt.label} selected={local.sortBy === opt.value} onPress={() => setLocal((f) => ({ ...f, sortBy: opt.value }))} />
              ))}
            </View>
          </Section>
        ) : null}

        {!isServices ? (
          <Section title="Price Range (KES)">
            <View className="flex-row gap-item">
              <NumberField label="Min" value={local.minPrice} placeholder="0" onChange={(n) => setLocal((f) => ({ ...f, minPrice: n }))} />
              <NumberField
                label="Max"
                value={local.maxPrice >= NO_MAX_PRICE ? 0 : local.maxPrice}
                placeholder="No limit"
                onChange={(n) => setLocal((f) => ({ ...f, maxPrice: n || NO_MAX_PRICE }))}
              />
            </View>
          </Section>
        ) : null}

        {!isCommercial && !isServices ? (
          <Section title="Bedrooms">
            <View className="flex-row gap-stack">
              {[1, 2, 3, 4, 5].map((b) => (
                <Chip
                  key={b}
                  label={b === 5 ? "5+" : String(b)}
                  accessibilityLabel={`${b === 5 ? "5 or more" : b} bedrooms`}
                  selected={local.bedrooms.includes(b)}
                  onPress={() => setLocal((f) => ({ ...f, bedrooms: toggle(f.bedrooms, b) }))}
                />
              ))}
            </View>
          </Section>
        ) : null}

        <Section title={isServices ? "Trust & Verification" : "Property Features"}>
          <Toggle label="✓ Verified Only" value={local.verified} onChange={(verified) => setLocal((f) => ({ ...f, verified }))} />
          <Toggle label="😊 Verified by smile.id" value={local.smileIdVerified} onChange={(smileIdVerified) => setLocal((f) => ({ ...f, smileIdVerified }))} />
          {!isCommercial && !isServices ? (
            <>
              <Toggle label="🏠 Furnished" value={local.furnished} onChange={(furnished) => setLocal((f) => ({ ...f, furnished }))} />
              <Toggle label="🐾 Pet Friendly" value={local.petFriendly} onChange={(petFriendly) => setLocal((f) => ({ ...f, petFriendly }))} />
            </>
          ) : null}
        </Section>

        {!isServices ? (
          <Section title={isCommercial ? "Space Features" : "Amenities"}>
            <View className="flex-row flex-wrap gap-x-stack">
              {(isCommercial ? commercialAmenities : residentialAmenities).map((a) => (
                <Chip key={a} label={a} selected={local.amenities.includes(a)} onPress={() => setLocal((f) => ({ ...f, amenities: toggle(f.amenities, a) }))} />
              ))}
            </View>
          </Section>
        ) : null}
      </ScrollView>
      <View
        className="px-margin pt-item"
        style={{ paddingBottom: space.item + insets.bottom, borderTopWidth: hairline, borderTopColor: colors.border, backgroundColor: colors.background }}
      >
        <Button
          className="min-h-[52px]"
          onPress={() => {
            setHome({ filters: local });
            leave();
          }}
        >
          Apply Filters
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

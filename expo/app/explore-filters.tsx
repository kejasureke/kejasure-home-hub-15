import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/Chip";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { categoriesFor, exploreHomes, exploreProviders, exploreServiceCategories, foundLine, hasPick, priceRangesFor } from "@/lib/explore";
import { getExplore, setExplore, useExplore } from "@/lib/explore-state";
import { readable } from "@/lib/layout";
import { useListings } from "@/lib/listings";
import { useServices } from "@/lib/services";
import { hairline, space, useThemeColors } from "@/lib/theme";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-stack pt-group">
      <Text accessibilityRole="header" className="text-[13px] font-bold uppercase text-muted-foreground">
        {title}
      </Text>
      <View className="flex-row flex-wrap gap-stack">{children}</View>
    </View>
  );
}

/** Explore's quick filters: each tap applies at once to the results behind the sheet. */
export default function ExploreFiltersScreen() {
  const listings = useListings();
  const providers = useServices();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const explore = useExplore();
  const isServices = explore.segment === "Services";
  const count = isServices ? exploreProviders(providers, explore).length : exploreHomes(listings, explore).length;

  // Opened from Explore itself, the picks made here open the results once the sheet is gone.
  useEffect(
    () => () => {
      if (from === "explore" && hasPick(getExplore())) setExplore({ openResults: true });
    },
    [from],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group }}>
        <Text className="text-[15px] text-muted-foreground">{explore.segment} · Tap to apply instantly</Text>
        {isServices ? (
          <Group title="Service category">
            {exploreServiceCategories.map((cat) => (
              <Chip key={cat.label} label={cat.label} selected={explore.service === cat.label} onPress={() => setExplore({ service: explore.service === cat.label ? "" : cat.label })} />
            ))}
          </Group>
        ) : (
          <>
            <Group title="Category">
              {categoriesFor(explore.segment).map((cat) => (
                <Chip key={cat.label} label={cat.label} selected={explore.category === cat.label} onPress={() => setExplore({ category: explore.category === cat.label ? "" : cat.label })} />
              ))}
            </Group>
            <Group title="Price range">
              {priceRangesFor(explore.segment).map((range) => (
                <Chip key={range.label} label={range.label} selected={explore.price === range.label} onPress={() => setExplore({ price: explore.price === range.label ? "" : range.label })} />
              ))}
            </Group>
          </>
        )}
      </ScrollView>
      <View
        className="flex-row gap-stack px-margin pt-item"
        style={{ paddingBottom: insets.bottom + space.item, borderTopWidth: hairline, borderTopColor: colors.border }}
      >
        <Button variant="tinted" className="flex-1" onPress={() => setExplore({ category: "", price: "", service: "", area: "" })}>
          Clear all
        </Button>
        <Button className="flex-1" accessibilityLabel={`Show results, ${foundLine(count, isServices)}`} onPress={() => router.back()}>
          Show results
        </Button>
      </View>
    </View>
  );
}

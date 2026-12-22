import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SegmentedControl } from "@/components/native";
import { Row } from "@/components/Row";
import { Text } from "@/components/ui/Text";
import { exploreGroups } from "@/lib/explore";
import { readable } from "@/lib/layout";
import type { ListingKind } from "@/lib/listings";
import { space } from "@/lib/theme";

const kinds: { label: string; value: ListingKind }[] = [
  { label: "Rentals", value: "rental" },
  { label: "Short stays", value: "shortstay" },
  { label: "Business", value: "commercial" },
];

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const [kind, setKind] = useState<ListingKind>("rental");
  const groups = useMemo(() => exploreGroups(kind), [kind]);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: space.stack,
        paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
      }}
    >
      <SegmentedControl options={kinds} value={kind} onChange={setKind} />
      {groups.map((group) => (
        <View key={group.title} className="pt-group">
          <Text accessibilityRole="header" className="pb-stack text-[22px] font-bold">
            {group.title}
          </Text>
          {group.filters.map((filter, index) => (
            <Row
              key={filter.id}
              label={filter.label}
              value={String(filter.count)}
              last={index === group.filters.length - 1}
              onPress={() => router.push({ pathname: "/explore-results", params: { kind, filter: filter.id } })}
            />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

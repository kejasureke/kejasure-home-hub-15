import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { inSegment } from "@/lib/home-feed";
import { segments, type Segment } from "@/lib/home-state";
import { readable } from "@/lib/layout";
import { formatKesShort, useListings, photoSource } from "@/lib/listings";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function CompareSelectScreen() {
  const listings = useListings();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ segment?: string }>();
  const segment: Segment = segments.includes(params.segment as Segment) ? (params.segment as Segment) : "Rentals";
  const [picked, setPicked] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const homes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter(
      (p) => inSegment(p, segment) && (q === "" || [p.title, p.estate, p.county].some((field) => field.toLowerCase().includes(q))),
    );
  }, [segment, search, listings]);

  const toggle = (id: string) => {
    tick();
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 2 ? prev : [...prev, id]));
  };

  const header = (
    <View className="gap-item pb-item">
      <Text className="text-center text-[15px] text-muted-foreground">Select 2 properties to compare side by side</Text>
      <Input value={search} onChangeText={setSearch} placeholder="Search by name or location..." accessibilityLabel="Search by name or location" returnKeyType="search" />
      <View className="flex-row gap-item">
        {[0, 1].map((i) => {
          const home = listings.find((p) => p.id === picked[i]);
          return (
            <View
              key={i}
              className={cn("min-h-[48px] flex-1 items-center justify-center rounded-control px-stack", home ? "bg-primary/15" : "bg-muted")}
              style={{ borderWidth: hairline, borderColor: home ? colors.primary : colors.border }}
            >
              <Text numberOfLines={1} className={cn("text-[13px] font-medium", home ? "text-primary" : "text-muted-foreground")}>
                {home ? home.title : `Property ${i + 1}`}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={homes}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: space.group }}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View className="h-stack" />}
        ListEmptyComponent={<Text className="py-pause text-center text-[15px] text-muted-foreground">No properties found</Text>}
        renderItem={({ item: p }) => {
          const isPicked = picked.includes(p.id);
          const blocked = picked.length >= 2 && !isPicked;
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={p.title}
              accessibilityState={{ checked: isPicked, disabled: blocked }}
              disabled={blocked}
              onPress={() => toggle(p.id)}
              className={cn("min-h-[72px] flex-row items-center gap-item p-item active:opacity-80", isPicked ? "bg-primary/15" : "bg-card", blocked ? "opacity-40" : "")}
              style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: isPicked ? colors.primary : colors.border }}
            >
              <View
                className={cn("h-[24px] w-[24px] items-center justify-center rounded-[6px]", isPicked ? "bg-primary" : "")}
                style={{ borderWidth: isPicked ? 0 : 2, borderColor: colors.mutedForeground }}
              >
                {isPicked ? <SymbolView {...symbolProps("checkmark")} tintColor={colors.primaryForeground} size={14} /> : null}
              </View>
              <Image source={photoSource(p.images[0])} contentFit="cover" style={{ width: 56, height: 56, borderRadius: radius.control }} />
              <View className="flex-1 gap-[2px]">
                <Text numberOfLines={1} className="text-[15px] font-semibold">
                  {p.title}
                </Text>
                <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
                  {p.estate}, {p.county}
                </Text>
                <Text className="text-[13px] font-bold text-primary">
                  {formatKesShort(p.price)}
                  <Text className="text-[13px] font-normal text-muted-foreground">
                    {p.priceUnit} · {p.bedrooms} bed{p.verified ? " · Verified" : ""}
                  </Text>
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
      <View className="bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item, borderTopWidth: hairline, borderTopColor: colors.border }}>
        <View style={readable}>
          <Button
            disabled={picked.length !== 2}
            accessibilityState={{ disabled: picked.length !== 2 }}
            className={picked.length === 2 ? "" : "bg-muted"}
            onPress={() => router.replace({ pathname: "/compare", params: { a: picked[0], b: picked[1] } })}
          >
            {picked.length === 2 ? "Compare Now" : picked.length === 1 ? "Select 1 more property" : "Select 2 properties to compare"}
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

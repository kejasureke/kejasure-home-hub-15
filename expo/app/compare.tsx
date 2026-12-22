import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { compareHomes, compareRows, type Verdict } from "@/lib/compare";
import { readable } from "@/lib/layout";
import { formatKes, photoSource, useListings, type Listing } from "@/lib/listings";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const cellTone: Record<Verdict, string> = { better: "bg-primary/15", worse: "bg-destructive/15", equal: "bg-muted" };
const textTone: Record<Verdict, string> = { better: "text-primary", worse: "text-destructive", equal: "text-foreground" };

export default function CompareScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ a?: string; b?: string }>();
  const listings = useListings();
  const a = listings.find((l) => l.id === params.a);
  const b = listings.find((l) => l.id === params.b);

  if (!a || !b) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        <EmptyState
          title="Pick two homes to compare"
          description="Their price, rooms and amenities show side by side."
          action={{ label: "Choose homes", onPress: () => router.replace("/compare-select") }}
        />
      </View>
    );
  }

  const homes: [Listing, Listing] = [a, b];
  const { scoreA, scoreB, winner } = compareHomes(a, b);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: insets.bottom + space.group, gap: space.inset }}
    >
      <View className="flex-row gap-item">
        {homes.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${p.title}`}
            onPress={() => router.push({ pathname: "/listing/[id]", params: { id: p.id } })}
            className="flex-1 overflow-hidden bg-card active:opacity-80"
            style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
          >
            <Image source={photoSource(p.images[0])} contentFit="cover" style={{ aspectRatio: 4 / 3 }} />
            <View className="gap-inline p-item">
              <Text numberOfLines={2} className="text-[15px] font-semibold leading-5">
                {p.title}
              </Text>
              <Text className="text-[15px] font-bold text-primary">
                {formatKes(p.price)}
                <Text className="text-[13px] font-normal text-muted-foreground">{p.priceUnit}</Text>
              </Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View className={cn("items-center gap-inline rounded-control p-inset", winner ? "bg-primary/15" : "bg-muted")}>
        <SymbolView {...symbolProps("trophy")} tintColor={winner ? colors.primary : colors.mutedForeground} size={24} />
        <Text className={cn("text-center text-[17px] font-bold", winner ? "text-primary" : "")}>{winner ? winner.title : "It's a tie!"}</Text>
        <Text className="text-center text-[13px] text-muted-foreground">
          {winner
            ? `Wins in ${Math.max(scoreA, scoreB)} vs ${Math.min(scoreA, scoreB)} metrics`
            : `Both properties score equally (${scoreA} each)`}
        </Text>
      </View>

      <View className="flex-row items-center justify-center gap-inset">
        <View className="flex-row items-center gap-inline">
          <View className="h-[12px] w-[12px] rounded-[3px] bg-primary/40" />
          <Text className="text-[13px] text-muted-foreground">Better</Text>
        </View>
        <View className="flex-row items-center gap-inline">
          <View className="h-[12px] w-[12px] rounded-[3px] bg-destructive/40" />
          <Text className="text-[13px] text-muted-foreground">Worse</Text>
        </View>
      </View>

      {compareRows.map((row) => (
        <View key={row.label} className="gap-inline">
          <Text className="text-[13px] font-semibold text-muted-foreground">{row.label}</Text>
          <View className="flex-row gap-item">
            {homes.map((p, i) => {
              const verdict: Verdict = row.compare ? row.compare(p, homes[i === 0 ? 1 : 0]) : "equal";
              return (
                <View
                  key={p.id}
                  accessible
                  accessibilityLabel={`${row.label}, ${p.title}: ${row.render(p)}${verdict === "equal" ? "" : `, ${verdict}`}`}
                  className={cn("flex-1 rounded-control px-item py-stack", cellTone[verdict])}
                >
                  <Text className={cn("text-[15px] font-medium", textTone[verdict])}>{row.render(p)}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ))}

      <View className="gap-inline">
        <Text className="text-[13px] font-semibold text-muted-foreground">Amenities</Text>
        <View className="flex-row gap-item">
          {homes.map((p, i) => {
            const other = homes[i === 0 ? 1 : 0];
            return (
              <View key={p.id} className="flex-1 flex-row flex-wrap content-start gap-inline">
                {p.amenities.map((amenity) => {
                  const unique = !other.amenities.includes(amenity);
                  return (
                    <View key={amenity} className={cn("rounded-[6px] px-stack py-[2px]", unique ? "bg-primary/15" : "bg-muted")}>
                      <Text className={cn("text-[13px] font-medium", unique ? "text-primary" : "text-foreground")}>{amenity}</Text>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

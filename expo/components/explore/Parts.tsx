import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { ExploreIcon } from "@/lib/explore";
import type { NeighborhoodProfile } from "@/lib/neighborhoods";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, useThemeColors } from "@/lib/theme";

const wifi: ExploreIcon = { sf: "wifi" };

export function Icon({ icon, size = 20, color }: { icon: ExploreIcon; size?: number; color?: string }) {
  const colors = useThemeColors();
  return <SymbolView {...symbolProps(icon.sf, icon.android ? { android: icon.android } : {})} tintColor={color ?? colors.primary} size={size} />;
}

export function Heading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="text-[20px] font-bold">
      {children}
    </Text>
  );
}

/** A discovery tile: an icon (or none, for budgets), the name, and how many it holds. */
export function Tile({ label, count, icon, width, onPress }: { label: string; count: string; icon?: ExploreIcon; width: number; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count}`}
      onPress={onPress}
      className="min-h-[72px] flex-row items-center gap-item bg-card p-item active:opacity-70"
      style={{ width, borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
    >
      {icon ? (
        <View className="h-[40px] w-[40px] items-center justify-center rounded-control bg-primary/15">
          <Icon icon={icon} />
        </View>
      ) : null}
      <View className="flex-1 gap-[2px]">
        <Text className={icon ? "text-[15px] font-semibold" : "text-[17px] font-bold text-primary"}>{label}</Text>
        <Text className="text-[13px] text-muted-foreground">{count}</Text>
      </View>
    </Pressable>
  );
}

function Score({ icon, value, label }: { icon: ExploreIcon; value: string; label: string }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-inline rounded-control bg-muted px-stack py-inline" accessible accessibilityLabel={`${label} ${value}`}>
      <Icon icon={icon} size={13} color={colors.primary} />
      <Text className="text-[13px] font-medium text-muted-foreground">{value}</Text>
    </View>
  );
}

const scoreIcons = {
  safety: { sf: "shield" },
  water: { sf: "drop" },
  power: { sf: "bolt" },
  walk: { sf: "figure.walk" },
} satisfies Record<string, ExploreIcon>;

/** A neighbourhood on Explore: where it is, what is listed there, and its four scores out of ten. */
export function AreaCard({ area, listingCount, onPress }: { area: NeighborhoodProfile; listingCount: number; onPress: () => void }) {
  const colors = useThemeColors();
  const avg = Math.round((area.avgRent1BR + area.avgRent2BR) / 2 / 1000);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${area.estate}, ${area.county}, ${listingCount} listings`}
      onPress={onPress}
      className="gap-item bg-card p-inset active:opacity-70"
      style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
    >
      <View className="flex-row items-center gap-item">
        <View className="h-[40px] w-[40px] items-center justify-center rounded-control bg-primary/15">
          <Icon icon={{ sf: "mappin" }} />
        </View>
        <View className="flex-1 gap-[2px]">
          <Text className="text-[17px] font-bold">{area.estate}</Text>
          <Text className="text-[13px] text-muted-foreground">
            {area.county} · {listingCount} {listingCount === 1 ? "listing" : "listings"} · ~KES {avg}K avg
          </Text>
        </View>
      </View>
      <View className="flex-row flex-wrap gap-stack">
        <Score icon={scoreIcons.safety} value={`${area.safetyRating}/10`} label="Safety" />
        <Score icon={scoreIcons.water} value={`${area.waterReliability}/10`} label="Water" />
        <Score icon={scoreIcons.power} value={`${area.electricityReliability}/10`} label="Power" />
        <Score icon={scoreIcons.walk} value={`${area.walkabilityScore}/10`} label="Walk" />
      </View>
    </Pressable>
  );
}

function Fact({ icon, text }: { icon: ExploreIcon; text: string }) {
  if (!text) return null;
  return (
    <View className="w-[47%] flex-row items-start gap-inline">
      <View className="pt-[2px]">
        <Icon icon={icon} size={13} />
      </View>
      <Text className="flex-1 text-[13px] leading-[18px] text-muted-foreground">{text}</Text>
    </View>
  );
}

/** The "Area Insights" panel above an area's results; it folds away. */
export function AreaInsights({ area }: { area: NeighborhoodProfile }) {
  const colors = useThemeColors();
  const [collapsed, setCollapsed] = useState(false);
  const rents = [
    { label: "1BR", value: `KES ${(area.avgRent1BR / 1000).toFixed(0)}K` },
    { label: "2BR", value: `KES ${(area.avgRent2BR / 1000).toFixed(0)}K` },
    { label: "3BR", value: `KES ${(area.avgRent3BR / 1000).toFixed(0)}K` },
    { label: "Roads", value: area.roadAccess },
  ];
  return (
    <View className="bg-card px-inset" style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Area Insights"
        accessibilityState={{ expanded: !collapsed }}
        onPress={() => setCollapsed((v) => !v)}
        className="min-h-[48px] flex-row items-center gap-stack active:opacity-70"
      >
        <Icon icon={{ sf: "mappin" }} size={16} />
        <Text className="flex-1 text-[15px] font-semibold">Area Insights</Text>
        <SymbolView {...symbolProps(collapsed ? "chevron.down" : "chevron.up")} tintColor={colors.mutedForeground} size={14} />
      </Pressable>
      {collapsed ? null : (
        <View className="gap-item pb-inset">
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{area.summary}</Text>
          <View className="flex-row flex-wrap gap-stack">
            <Score icon={scoreIcons.safety} value={`Safety ${area.safetyRating}`} label="Safety" />
            <Score icon={scoreIcons.water} value={`Water ${area.waterReliability}`} label="Water" />
            <Score icon={scoreIcons.power} value={`Power ${area.electricityReliability}`} label="Power" />
            <Score icon={scoreIcons.walk} value={`Walk ${area.walkabilityScore}`} label="Walk" />
            <Score icon={{ sf: "speaker.wave.2" }} value={area.noiseLevel} label="Noise" />
          </View>
          <View className="flex-row flex-wrap justify-between gap-y-stack">
            <Fact icon={{ sf: "bus" }} text={area.transportOptions.slice(0, 3).join(", ")} />
            <Fact icon={{ sf: "bag" }} text={area.nearestMall} />
            <Fact icon={{ sf: "graduationcap" }} text={area.nearbySchools.slice(0, 2).join(", ")} />
            <Fact icon={{ sf: "cross.case" }} text={area.nearbyHospitals.slice(0, 2).join(", ")} />
            <Fact icon={wifi} text={area.internetProviders.slice(0, 3).join(", ")} />
            <Fact icon={{ sf: "tree" }} text={area.greenSpaces.slice(0, 2).join(", ")} />
          </View>
          <View className="flex-row pt-item" style={{ borderTopWidth: hairline, borderTopColor: colors.border }}>
            {rents.map((r) => (
              <View key={r.label} className="flex-1 items-center gap-[2px]">
                <Text className="text-[13px] text-muted-foreground">{r.label}</Text>
                <Text className="text-[13px] font-bold">{r.value}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

import { Image } from "expo-image";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { formatKes, formatKesShort, photoSource, type Listing } from "@/lib/listings";
import type { ServiceProvider } from "@/lib/sample-services";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="px-margin text-[20px] font-bold">
      {children}
    </Text>
  );
}

export function Rail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-item">
      <SectionTitle>{title}</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.item }}>
        {children}
      </ScrollView>
    </View>
  );
}

/** A small home card for the rails: photo, title, short price, and one optional line or badge. */
export function RailHome({ home, wide = false, badge, note }: { home: Listing; wide?: boolean; badge?: string; note?: string }) {
  const router = useRouter();
  const colors = useThemeColors();
  const unit = home.priceUnit === "/night" ? "/night" : "/month";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${home.title}, ${formatKes(home.price)}${unit}`}
      onPress={() => router.push({ pathname: "/listing/[id]", params: { id: home.id } })}
      className="overflow-hidden bg-card active:opacity-80"
      style={{ width: wide ? 200 : 160, borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
    >
      <View style={{ aspectRatio: wide ? 16 / 10 : 4 / 3 }} className="bg-muted">
        <Image source={photoSource(home.images[0])} contentFit="cover" style={{ flex: 1 }} />
        {badge ? (
          <View className="absolute left-stack top-stack rounded-full bg-primary px-stack py-[2px]">
            <Text className="text-[13px] font-semibold text-primary-foreground">{badge}</Text>
          </View>
        ) : null}
      </View>
      <View className="gap-[2px] p-item">
        <Text numberOfLines={1} className="text-[15px] font-semibold">
          {home.title}
        </Text>
        {wide ? (
          <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
            {home.estate}, {home.county}
          </Text>
        ) : null}
        <Text className="text-[15px] font-bold text-primary">
          {wide ? formatKes(home.price) : formatKesShort(home.price)}
          <Text className="text-[13px] font-normal text-muted-foreground">{unit}</Text>
        </Text>
        {note ? <Text className="text-[13px] text-muted-foreground">{note}</Text> : null}
      </View>
    </Pressable>
  );
}

export function RailService({ provider }: { provider: ServiceProvider }) {
  const colors = useThemeColors();
  return (
    <View
      accessible
      accessibilityLabel={`${provider.name}, ${provider.category}, rated ${provider.rating}`}
      className="items-center gap-[2px] bg-card p-item"
      style={{ width: 140, borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
    >
      <Text className="pb-inline text-[26px] leading-[34px]">{provider.avatar}</Text>
      <Text numberOfLines={1} className="text-[15px] font-semibold">
        {provider.name}
      </Text>
      <Text className="text-[13px] text-muted-foreground">{provider.category}</Text>
      <Text className="text-[13px] font-bold" style={{ color: colors.gold }}>
        ⭐ {provider.rating}
      </Text>
    </View>
  );
}

export function ServiceCard({ provider }: { provider: ServiceProvider }) {
  const colors = useThemeColors();
  const ribbon = provider.boostKind === "hotdeal" ? "🔥 Hot Offer" : provider.boostKind === "silver" ? "🥈 Just bumped" : "⭐ Featured Service";
  return (
    <View className="gap-stack bg-card p-inset" style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}>
      <View className="flex-row gap-item">
        <View className="h-[56px] w-[56px] items-center justify-center rounded-control bg-muted">
          <Text className="text-[26px] leading-[34px]">{provider.avatar}</Text>
        </View>
        <View className="flex-1 gap-[2px]">
          <View className="flex-row items-center gap-stack">
            <Text numberOfLines={1} className="shrink text-[17px] font-semibold">
              {provider.name}
            </Text>
            <Text className="text-[13px] font-semibold text-primary">{provider.tier}</Text>
          </View>
          <Text className="text-[15px] text-muted-foreground">
            {provider.category}
            {provider.subServices?.length ? ` · ${provider.subServices.join(", ")}` : ""}
          </Text>
          {provider.price ? <Text className="text-[15px] font-semibold text-primary">{provider.price}</Text> : null}
        </View>
      </View>
      <Text className="text-[15px] text-muted-foreground">{provider.description}</Text>
      <View className="flex-row flex-wrap items-center gap-item">
        <Text className="text-[13px] font-semibold">
          ⭐ {provider.rating} <Text className="text-[13px] font-normal text-muted-foreground">({provider.reviews})</Text>
        </Text>
        <Text className="text-[13px] text-muted-foreground">🕒 {provider.responseSpeed}</Text>
        <Text className="text-[13px] text-muted-foreground">📍 {provider.areaServed}</Text>
      </View>
      {provider.busyNow ? (
        <Text className="text-[13px] font-semibold">🟠 Busy right now</Text>
      ) : provider.availability ? (
        <Text className="text-[13px] font-medium text-primary">📅 {provider.availability}</Text>
      ) : null}
      {provider.boosted ? (
        <Text className="text-[13px] font-bold" style={{ color: colors.gold }}>
          {ribbon}
        </Text>
      ) : null}
    </View>
  );
}

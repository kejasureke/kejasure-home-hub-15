import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Chip } from "@/components/Chip";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { serviceRequestCopy, unlockLine } from "@/lib/request-copy";
import type { ServiceProvider } from "@/lib/sample-services";
import { siteUrl } from "@/lib/site";
import { isLiveId } from "@/lib/listings";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

function Stars({ rating }: { rating: number }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row gap-[1px]" accessible accessibilityLabel={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <SymbolView key={n} {...symbolProps("star.fill")} tintColor={n <= rating ? colors.gold : colors.border} size={12} />
      ))}
    </View>
  );
}

function Photo({ path, label, width = 112, height = 80 }: { path: string; label: string; width?: number; height?: number }) {
  const colors = useThemeColors();
  const uri = siteUrl(path);
  return (
    <View className="overflow-hidden bg-muted" style={{ width, height, borderRadius: radius.control, borderWidth: hairline, borderColor: colors.border }}>
      {uri ? <Image source={{ uri }} contentFit="cover" transition={200} accessibilityLabel={label} style={{ flex: 1 }} /> : null}
    </View>
  );
}

/** A provider on the Services tab: who they are, their reviews and past work, and the request button. */
export function ServiceCard({ provider, signedIn }: { provider: ServiceProvider; signedIn: boolean }) {
  const colors = useThemeColors();
  const router = useRouter();
  const [showReviews, setShowReviews] = useState(false);
  const [showPortfolio, setShowPortfolio] = useState(false);
  const [activeProject, setActiveProject] = useState(0);
  const copy = serviceRequestCopy(provider);
  const ribbon = provider.boostKind === "hotdeal" ? "🔥 Hot Offer" : provider.boostKind === "silver" ? "🥈 Just bumped" : "⭐ Featured Service";
  const reviews = provider.recentReviews ?? [];
  const portfolio = provider.portfolio ?? [];
  const project = portfolio[activeProject];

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
            {isLiveId(provider.id) ? null : <Text className="text-[13px] font-semibold text-primary">{provider.tier}</Text>}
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
          {provider.reviews > 0 ? `⭐ ${provider.rating} ` : "New on KejaSure"}
          {provider.reviews > 0 ? <Text className="text-[13px] font-normal text-muted-foreground">({provider.reviews})</Text> : null}
        </Text>
        {provider.responseSpeed ? <Text className="text-[13px] text-muted-foreground">🕒 {provider.responseSpeed}</Text> : null}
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

      {reviews.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showReviews }}
          onPress={() => setShowReviews((v) => !v)}
          className="min-h-[44px] flex-row items-center gap-inline self-start active:opacity-70"
        >
          <SymbolView {...symbolProps(showReviews ? "chevron.up" : "chevron.down")} tintColor={colors.primary} size={14} />
          <Text className="text-[15px] font-medium text-primary">
            {showReviews ? "Hide reviews" : `See ${reviews.length} recent review${reviews.length > 1 ? "s" : ""}`}
          </Text>
        </Pressable>
      ) : null}
      {showReviews
        ? reviews.map((review) => (
            <View key={`${review.author}-${review.date}`} className="gap-inline rounded-control bg-muted p-item">
              <View className="flex-row items-center gap-stack">
                <Text className="text-[13px] font-semibold">{review.author}</Text>
                <Stars rating={review.rating} />
                <Text className="flex-1 text-right text-[13px] text-muted-foreground">{review.date}</Text>
              </View>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">{review.text}</Text>
            </View>
          ))
        : null}

      {portfolio.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showPortfolio }}
          onPress={() => {
            setShowPortfolio((v) => !v);
            setActiveProject(0);
          }}
          className="min-h-[44px] flex-row items-center gap-inline self-start active:opacity-70"
        >
          <SymbolView {...symbolProps("photo")} tintColor={colors.primary} size={16} />
          <Text className="text-[15px] font-medium text-primary">
            {showPortfolio ? "Hide portfolio" : `View ${portfolio.length} project${portfolio.length > 1 ? "s" : ""}`}
          </Text>
        </Pressable>
      ) : null}
      {showPortfolio && project ? (
        <View className="gap-stack">
          {portfolio.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.stack }}>
              {portfolio.map((p, i) => (
                <Chip key={p.title} label={p.title} selected={i === activeProject} onPress={() => setActiveProject(i)} />
              ))}
            </ScrollView>
          ) : (
            <Text className="text-[13px] font-semibold">{project.title}</Text>
          )}
          {project.beforeAfter ? (
            <View className="flex-row gap-stack">
              {(["before", "after"] as const).map((side) => (
                <View key={side} className="flex-1 gap-inline">
                  <View className="overflow-hidden bg-muted" style={{ aspectRatio: 4 / 3, borderRadius: radius.control, borderWidth: hairline, borderColor: colors.border }}>
                    {siteUrl(project.beforeAfter![side]) ? (
                      <Image
                        source={{ uri: siteUrl(project.beforeAfter![side]) }}
                        contentFit="cover"
                        transition={200}
                        accessibilityLabel={`${project.title}, ${side}`}
                        style={{ flex: 1 }}
                      />
                    ) : null}
                  </View>
                  <Text className="text-center text-[13px] font-semibold text-muted-foreground">{side === "before" ? "Before" : "After"}</Text>
                </View>
              ))}
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.stack }}>
              {project.photos.map((photo, i) => (
                <Photo key={photo} path={photo} label={`${project.title} ${i + 1}`} />
              ))}
            </ScrollView>
          )}
        </View>
      ) : null}

      {signedIn ? (
        <View className="gap-stack pt-inline">
          <Button
            accessibilityLabel={`${copy.cta}, ${provider.name}`}
            onPress={() => router.push({ pathname: "/service-request/[id]", params: { id: provider.id } })}
          >
            {copy.cta}
          </Button>
          <Text className="text-center text-[13px] text-muted-foreground">{unlockLine(copy)}</Text>
        </View>
      ) : (
        <View className="gap-item rounded-control bg-muted p-item">
          <View className="flex-row gap-stack">
            <SymbolView {...symbolProps("lock")} tintColor={colors.mutedForeground} size={16} />
            <Text className="flex-1 text-[13px] leading-[18px] text-muted-foreground">Sign in free to send your request. {unlockLine(copy)}</Text>
          </View>
          <Button className="self-start" accessibilityLabel={`Sign in to request ${provider.name}`} onPress={() => router.push("/sign-in")}>
            Sign in
          </Button>
        </View>
      )}
    </View>
  );
}

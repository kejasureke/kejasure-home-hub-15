import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { greetingFor } from "@/lib/home-feed";
import { activeFilterCount, commitQuery, removeQuery, setHome, useHome } from "@/lib/home-state";
import { campusName } from "@/lib/rental-signals";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useUnread } from "@/lib/unread";
import { cn } from "@/lib/utils";

const trending = ["Kilimani 2BR", "Westlands furnished", "Diani short stay", "Karen villa", "CBD office"];
const huntModes = [
  ["all", "🏠", "All homes"],
  ["shared", "👥", "Shared"],
  ["students", "🎓", "Students"],
] as const;
export type HuntMode = (typeof huntModes)[number][0];

// One tagline per launch, as the website picks one per visit.
const seed = Math.floor(Math.random() * 3);

function ClearChip({ label, onPress, danger = false }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={danger ? label : `Remove filter ${label}`}
      onPress={onPress}
      hitSlop={8}
      className={cn("min-h-[32px] flex-row items-center rounded-full px-item active:opacity-70", danger ? "bg-white" : "bg-white/20")}
    >
      <Text className={cn("text-[13px] font-semibold capitalize", danger ? "text-destructive" : "text-white")}>{label} ✕</Text>
    </Pressable>
  );
}

export function HomeHeader({
  firstName,
  query,
  onQuery,
  commCategory,
  onCommCategory,
  huntMode,
  onHuntMode,
}: {
  firstName: string | null;
  query: string;
  onQuery: (next: string) => void;
  commCategory: string;
  onCommCategory: (next: string) => void;
  huntMode: HuntMode;
  onHuntMode: (next: HuntMode) => void;
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const home = useHome();
  const unread = useUnread();
  const [focused, setFocused] = useState(false);
  const { greeting, tagline } = greetingFor(new Date().getHours(), seed);
  const count = activeFilterCount(home, commCategory);
  const f = home.filters;
  const chips = [commCategory !== "All", !!home.county, ...f.commercialTypes.map(() => true), f.bedrooms.length > 0, f.verified, f.furnished].filter(Boolean).length;
  const pick = (q: string) => {
    onQuery(q);
    commitQuery(q);
    setFocused(false);
  };

  return (
    <View
      className="gap-item px-margin pb-margin"
      // iPhone insets the list for the status bar itself; elsewhere the band clears it.
      style={{ backgroundColor: colors.board, paddingTop: space.inset + (Platform.OS === "ios" ? 0 : insets.top) }}
    >
      <View className="flex-row items-start gap-stack">
        <View className="flex-1 gap-inline">
          <Text accessibilityRole="header" className="text-[22px] font-bold text-white">
            {greeting}
            {firstName ? `, ${firstName}` : ""}! 👋🏿
          </Text>
          <Text className="text-[15px] text-white/80">{tagline}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          onPress={() => router.push("/notifications")}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/15 active:opacity-70"
        >
          <SymbolView {...symbolProps("bell", { android: "notifications" })} tintColor={colors.boardInk} size={20} />
          {unread > 0 ? (
            <View className="absolute right-[2px] top-[2px] min-w-[18px] items-center rounded-full bg-destructive px-[4px]">
              <Text className="text-[11px] font-bold text-destructive-foreground">{unread > 9 ? "9+" : unread}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View className="min-h-[48px] flex-row items-center gap-stack rounded-control bg-card pl-item">
        <SymbolView {...symbolProps("magnifyingglass")} tintColor={colors.mutedForeground} size={20} />
        <TextInput
          value={query}
          onChangeText={onQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => commitQuery(query)}
          placeholder="Search properties, estates, landmarks..."
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Search properties, estates, landmarks"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          className="min-h-[48px] flex-1 text-[17px] text-foreground"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={count > 0 ? `Filters, ${count} active` : "Filters"}
          onPress={() => router.push("/filters")}
          className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
        >
          <SymbolView {...symbolProps("slider.horizontal.3")} tintColor={colors.mutedForeground} size={20} />
          {count > 0 ? (
            <View className="absolute right-[4px] top-[4px] min-w-[18px] items-center rounded-full bg-primary px-[4px]">
              <Text className="text-[11px] font-bold text-primary-foreground">{count}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {focused && (home.recentQueries.length > 0 || !query) ? (
        <View className="rounded-control bg-card px-item py-stack">
          {home.recentQueries.length > 0 ? (
            <>
              <Text className="pt-inline text-[13px] font-semibold text-muted-foreground">Recent searches</Text>
              {home.recentQueries.map((q) => (
                <View key={q} className="min-h-[44px] flex-row items-center">
                  <Pressable accessibilityRole="button" onPress={() => pick(q)} className="min-h-[44px] flex-1 justify-center active:opacity-60">
                    <Text numberOfLines={1} className="text-[15px]">
                      {q}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${q} from recent searches`}
                    onPress={() => removeQuery(q)}
                    className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
                  >
                    <SymbolView {...symbolProps("xmark")} tintColor={colors.mutedForeground} size={14} />
                  </Pressable>
                </View>
              ))}
            </>
          ) : null}
          <Text className="pt-inline text-[13px] font-semibold text-muted-foreground">Trending</Text>
          {trending.map((q) => (
            <Pressable key={q} accessibilityRole="button" onPress={() => pick(q)} className="min-h-[44px] justify-center active:opacity-60">
              <Text className="text-[15px]">{q}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {chips > 0 ? (
        <View className="flex-row flex-wrap gap-stack">
          {chips >= 2 ? (
            <ClearChip
              danger
              label="Clear all"
              onPress={() => {
                onCommCategory("All");
                setHome({ county: "", estate: "", filters: { ...f, commercialTypes: [], bedrooms: [], verified: false, furnished: false, amenities: [] } });
              }}
            />
          ) : null}
          {commCategory !== "All" ? <ClearChip label={commCategory.replace(/_/g, " ")} onPress={() => onCommCategory("All")} /> : null}
          {home.county ? <ClearChip label={home.estate || home.county} onPress={() => setHome({ county: "", estate: "" })} /> : null}
          {f.commercialTypes.map((t) => (
            <ClearChip
              key={t}
              label={t.replace(/_/g, " ")}
              onPress={() => setHome({ filters: { ...f, commercialTypes: f.commercialTypes.filter((x) => x !== t) } })}
            />
          ))}
          {f.bedrooms.length > 0 ? <ClearChip label={`${f.bedrooms.join(",")} Bed`} onPress={() => setHome({ filters: { ...f, bedrooms: [] } })} /> : null}
          {f.verified ? <ClearChip label="Verified" onPress={() => setHome({ filters: { ...f, verified: false } })} /> : null}
          {f.furnished ? <ClearChip label="Furnished" onPress={() => setHome({ filters: { ...f, furnished: false } })} /> : null}
        </View>
      ) : null}

      {home.segment === "Rentals" ? (
        <View className="gap-stack">
          <View className="flex-row gap-stack">
            {huntModes.map(([id, icon, label]) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: huntMode === id }}
                onPress={() => {
                  onHuntMode(id);
                  if (id !== "students") setHome({ campus: "" });
                }}
                className={cn("min-h-[44px] flex-1 items-center justify-center rounded-full px-stack active:opacity-70", huntMode === id ? "bg-card" : "bg-white/20")}
              >
                <Text numberOfLines={1} className={cn("text-[15px] font-semibold", huntMode === id ? "text-foreground" : "text-white")}>
                  {icon} {label}
                </Text>
              </Pressable>
            ))}
          </View>
          {huntMode === "students" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Campus, ${campusName(home.campus) ?? "Near any campus"}`}
              onPress={() => router.push("/campus")}
              className="min-h-[48px] flex-row items-center rounded-control bg-card px-item active:opacity-80"
            >
              <Text numberOfLines={1} className="flex-1 text-[17px]">
                {campusName(home.campus) ?? "Near any campus"}
              </Text>
              <SymbolView {...symbolProps("chevron.down")} tintColor={colors.mutedForeground} size={16} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View className="flex-row gap-stack">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="KejaSure AI Match"
          onPress={() => router.push("/ai-match")}
          className="min-h-[48px] flex-1 flex-row items-center gap-stack rounded-control bg-white/20 px-item active:opacity-70"
        >
          <SymbolView {...symbolProps("sparkles")} tintColor={colors.boardInk} size={18} />
          <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold text-white">
            KejaSure AI Match
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Area Intel"
          onPress={() => router.push("/area-intel")}
          className="min-h-[48px] flex-1 flex-row items-center gap-stack rounded-control bg-white/20 px-item active:opacity-70"
        >
          <SymbolView {...symbolProps("building.2", { android: "apartment" })} tintColor={colors.boardInk} size={18} />
          <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold text-white">
            Area Intel
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

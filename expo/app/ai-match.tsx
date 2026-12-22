import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { matchHomes, suggestedQueries, type Match, type Recommendation } from "@/lib/ai-match";
import { readable } from "@/lib/layout";
import { formatKes, useListings, photoSource } from "@/lib/listings";
import { affordableRange, moveInEstimate } from "@/lib/rental-signals";
import { useServices } from "@/lib/services";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

export default function AiMatchScreen() {
  const listings = useListings();
  const providers = useServices();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ matches: Match[]; recommendations: Recommendation[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [showBudget, setShowBudget] = useState(false);
  const [pay, setPay] = useState("");
  const [otherCosts, setOtherCosts] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const budget = affordableRange(Number(pay), Number(otherCosts));
  const hasBudget = /(?:under|below|less than|max|budget)\s*(?:kes\s*)?\d/i.test(query);

  const search = (text?: string) => {
    const q = (text ?? query).trim();
    if (!q) return;
    setSearching(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setResults(matchHomes(q, listings, providers));
      setSearching(false);
    }, 500);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
      >
        <Text className="text-[15px] text-muted-foreground">Describe your dream home in plain language</Text>
        <View className="flex-row items-end gap-stack">
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={'Try: "Need a 2BR in Westlands with parking under 60k"'}
            placeholderTextColor={colors.mutedForeground}
            accessibilityLabel="Describe your dream home"
            multiline
            className="min-h-[64px] flex-1 rounded-control bg-muted px-item py-item text-[17px] text-foreground"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Find matches"
            disabled={!query.trim() || searching}
            onPress={() => search()}
            className="h-[48px] w-[48px] items-center justify-center rounded-control bg-primary active:opacity-80 disabled:opacity-40"
          >
            <Text className="text-[20px] font-bold text-primary-foreground">➤</Text>
          </Pressable>
        </View>

        {!hasBudget && !searching ? (
          <View className="gap-stack rounded-control bg-muted p-item">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showBudget }}
              onPress={() => setShowBudget((v) => !v)}
              className="min-h-[44px] flex-row items-center gap-stack active:opacity-70"
            >
              <Text className="flex-1 text-[15px] font-semibold">💡 Not sure of your budget? Work it out from your pay</Text>
              <Text className="text-[15px] text-muted-foreground">{showBudget ? "Hide" : "Open"}</Text>
            </Pressable>
            {showBudget ? (
              <View className="gap-stack">
                <Text className="text-[13px] font-semibold text-muted-foreground">Monthly take-home pay (KES)</Text>
                <Input value={pay} onChangeText={(t) => setPay(t.replace(/\D/g, ""))} placeholder="e.g. 45000" accessibilityLabel="Monthly take-home pay (KES)" keyboardType="number-pad" className="bg-card" />
                <Text className="text-[13px] font-semibold text-muted-foreground">Other fixed monthly costs (KES, optional)</Text>
                <Input value={otherCosts} onChangeText={(t) => setOtherCosts(t.replace(/\D/g, ""))} placeholder="e.g. loans, school fees" accessibilityLabel="Other fixed monthly costs (KES, optional)" keyboardType="number-pad" className="bg-card" />
                {budget.max > 0 ? (
                  <View className="gap-stack pt-inline">
                    <Text className="text-[17px] font-bold text-primary">
                      Suggested rent: {formatKes(budget.min)} – {formatKes(budget.max).replace("KES ", "")}
                    </Text>
                    <Text className="text-[13px] text-muted-foreground">
                      About {formatKes(moveInEstimate(budget.max))} to move in (deposit + first month). Guide only: about a third of pay. Nothing is saved.
                    </Text>
                    <Button
                      onPress={() => {
                        const q = `${query.trim().replace(/[.,]$/, "") || "Home"} under ${budget.max}`;
                        setQuery(q);
                        setShowBudget(false);
                        search(q);
                      }}
                    >
                      Match homes in my budget
                    </Button>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {!results && !searching ? (
          <View className="gap-stack pt-stack">
            <Text className="text-[15px] font-semibold text-muted-foreground">Try these:</Text>
            {suggestedQueries.map((sq) => (
              <Pressable
                key={sq}
                accessibilityRole="button"
                onPress={() => {
                  setQuery(sq);
                  search(sq);
                }}
                className="min-h-[44px] justify-center rounded-control bg-muted px-item py-stack active:opacity-70"
              >
                <Text className="text-[15px]">"{sq}"</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {searching ? (
          <View className="items-center gap-stack py-pause">
            <Text className="text-[17px] font-semibold">KejaSure AI is matching...</Text>
            <Text className="text-[15px] text-muted-foreground">Analyzing listings, location, and amenities</Text>
          </View>
        ) : null}

        {results && !searching ? (
          <View className="gap-item pt-stack">
            <View className="flex-row items-center">
              <Text accessibilityRole="header" className="flex-1 text-[20px] font-bold">
                {results.matches.length} Match{results.matches.length !== 1 ? "es" : ""} Found
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setResults(null);
                  setQuery("");
                }}
                className="min-h-[44px] justify-center active:opacity-60"
              >
                <Text className="text-[17px] font-semibold text-primary">New Search</Text>
              </Pressable>
            </View>
            {results.matches.length === 0 ? (
              <Text className="py-group text-center text-[15px] text-muted-foreground">No strong matches found. Try different criteria.</Text>
            ) : null}
            {results.matches.map((match, i) => (
              <Pressable
                key={match.home.id}
                accessibilityRole="button"
                accessibilityLabel={`${match.home.title}, ${match.confidence}% match`}
                onPress={() => router.push({ pathname: "/listing/[id]", params: { id: match.home.id } })}
                className="overflow-hidden bg-card active:opacity-80"
                style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
              >
                <View style={{ aspectRatio: 16 / 9 }} className="bg-muted">
                  <Image source={photoSource(match.home.images[0])} contentFit="cover" style={{ flex: 1 }} />
                  <View className="absolute left-item top-item rounded-full bg-primary px-item py-inline">
                    <Text className="text-[13px] font-bold text-primary-foreground">✨ {match.confidence}% match</Text>
                  </View>
                  {i === 0 ? (
                    <View className="absolute right-item top-item rounded-full px-item py-inline" style={{ backgroundColor: colors.plate }}>
                      <Text className="text-[13px] font-bold" style={{ color: colors.plateInk }}>
                        🏆 Best Match
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View className="gap-inline p-item">
                  <Text className="text-[17px] font-semibold">{match.home.title}</Text>
                  <Text className="text-[15px] text-muted-foreground">
                    📍 {match.home.estate}, {match.home.county}
                  </Text>
                  <Text className="text-[17px] font-bold text-primary">
                    {formatKes(match.home.price)}
                    {match.home.priceUnit}
                    {match.home.rating ? <Text className="text-[15px] font-semibold"> · ⭐ {match.home.rating}</Text> : null}
                  </Text>
                  <View className="flex-row flex-wrap gap-stack pt-inline">
                    {match.reasons.slice(0, 4).map((r) => (
                      <Text key={r} className="text-[13px] font-medium text-primary">
                        ✓ {r}
                      </Text>
                    ))}
                  </View>
                </View>
              </Pressable>
            ))}
            <Text accessibilityRole="header" className="pt-item text-[20px] font-bold">
              Recommendations
            </Text>
            {results.recommendations.map((rec) => (
              <View key={rec.title} className="gap-[2px] rounded-control bg-muted p-item">
                <Text className="text-[15px] font-semibold">{rec.title}</Text>
                <Text className="text-[13px] text-muted-foreground">{rec.description}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

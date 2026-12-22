import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { formatKes } from "@/lib/listings";
import { neighborhoodProfiles } from "@/lib/neighborhoods";
import { space, useThemeColors } from "@/lib/theme";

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

function Pills({ items }: { items: string[] }) {
  return (
    <View className="flex-row flex-wrap gap-stack">
      {items.map((item) => (
        <View key={item} className="rounded-full bg-muted px-item py-stack">
          <Text className="text-[15px] font-medium">{item}</Text>
        </View>
      ))}
    </View>
  );
}

export default function AreaReportScreen() {
  const { estate } = useLocalSearchParams<{ estate: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const area = neighborhoodProfiles.find((n) => n.estate === estate);
  if (!area) return <EmptyState title="No report for this area yet" />;

  const scoreColor = (score: number) => (score >= 8 ? colors.primary : score >= 6 ? colors.gold : colors.destructive);
  const levelColor = (level: string) =>
    ["Excellent", "Quiet", "Vibrant"].includes(level) ? colors.primary : ["Good", "Moderate"].includes(level) ? colors.gold : colors.destructive;
  const trend = area.rentTrend;
  const max = Math.max(...trend.map((p) => p.avg));
  const min = Math.min(...trend.map((p) => p.avg));
  const rising = (trend.at(-1)?.avg ?? 0) - (trend[0]?.avg ?? 0) >= 0;
  const scores = [
    { label: "Safety & Security", score: area.safetyRating },
    { label: "Water Reliability", score: area.waterReliability },
    { label: "Electricity", score: area.electricityReliability },
    { label: "Walkability", score: area.walkabilityScore },
  ];
  const quick = [
    { label: "Noise Level", value: area.noiseLevel, level: true },
    { label: "Road Access", value: area.roadAccess, level: true },
    { label: "Nightlife", value: area.nightlife, level: true },
    { label: "Nearest Mall", value: area.nearestMall, level: false },
  ];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom }}
    >
      <Stack.Screen options={{ title: area.estate }} />
      <Text className="text-[15px] text-muted-foreground">{area.county} County — Full Intelligence Report</Text>
      <Text className="pt-item text-[17px] leading-6">{area.summary}</Text>

      <Section title="Average Rent">
        <View className="flex-row gap-stack">
          {[
            { label: "1 BR", value: area.avgRent1BR },
            { label: "2 BR", value: area.avgRent2BR },
            { label: "3 BR", value: area.avgRent3BR },
          ].map((r) => (
            <View key={r.label} className="flex-1 items-center gap-inline rounded-control bg-muted p-item">
              <Text className="text-[13px] text-muted-foreground">{r.label}</Text>
              <Text className="text-[15px] font-bold">{formatKes(r.value)}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title={`Rent Trend (6 months) ${rising ? "↗" : "↘"}`}>
        <View className="flex-row items-end gap-stack rounded-control bg-muted p-item" style={{ height: 150 }}>
          {trend.map((point, i) => (
            <View key={point.month} className="flex-1 items-center justify-end gap-inline" style={{ height: "100%" }}>
              <Text className="text-[13px] text-muted-foreground">{(point.avg / 1000).toFixed(0)}K</Text>
              <View
                className="w-full rounded-t-[6px] bg-primary"
                style={{ height: 20 + ((point.avg - min) / (max - min || 1)) * 60, opacity: i === trend.length - 1 ? 1 : 0.35 }}
              />
              <Text className="text-[13px] text-muted-foreground">{point.month}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Area Quality Scores">
        {scores.map((s) => (
          <View key={s.label} className="gap-inline" accessible accessibilityLabel={`${s.label}, ${s.score.toFixed(1)} out of 10`}>
            <View className="flex-row justify-between">
              <Text className="text-[15px] font-medium">{s.label}</Text>
              <Text className="text-[15px] font-bold" style={{ color: scoreColor(s.score) }}>
                {s.score.toFixed(1)}/10
              </Text>
            </View>
            <View className="h-[8px] overflow-hidden rounded-full bg-muted">
              <View className="h-[8px] rounded-full" style={{ width: `${s.score * 10}%`, backgroundColor: scoreColor(s.score) }} />
            </View>
          </View>
        ))}
      </Section>

      <View className="flex-row flex-wrap gap-stack pt-group">
        {quick.map((item) => (
          <View key={item.label} className="min-w-[45%] flex-1 gap-inline rounded-control bg-muted p-item">
            <Text className="text-[13px] text-muted-foreground">{item.label}</Text>
            <Text className="text-[15px] font-semibold" style={item.level ? { color: levelColor(item.value) } : undefined}>
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      <Section title="Internet Providers">
        <Pills items={area.internetProviders} />
      </Section>
      <Section title="Transport Options">
        <Pills items={area.transportOptions} />
      </Section>
      <Section title="Nearby Schools">
        {area.nearbySchools.map((s) => (
          <Text key={s} className="text-[15px]">
            • {s}
          </Text>
        ))}
      </Section>
      <Section title="Nearby Hospitals">
        {area.nearbyHospitals.map((h) => (
          <Text key={h} className="text-[15px]">
            + {h}
          </Text>
        ))}
      </Section>
      {area.greenSpaces.length > 0 ? (
        <Section title="Green Spaces & Parks">
          <Pills items={area.greenSpaces} />
        </Section>
      ) : null}
      <Text className="pt-group text-[13px] text-muted-foreground">
        Data based on community reports, government stats, and verified resident feedback. Updated quarterly.
      </Text>
    </ScrollView>
  );
}

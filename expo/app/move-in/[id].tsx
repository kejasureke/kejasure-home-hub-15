import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { beginVisit, setExplore } from "@/lib/explore-state";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { moveInItems, moveInProgress, toggleDone } from "@/lib/move-in";
import { readMoveIn, saveMoveIn } from "@/lib/phone-notes";
import { useServices } from "@/lib/services";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

export default function MoveInScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const services = useServices();
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    void readMoveIn(id).then(setDone);
  }, [id]);

  const progress = moveInProgress(done);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
    >
      {title ? <Text className="text-[15px] text-muted-foreground">{title}</Text> : null}
      <View className="gap-stack">
        <Text accessibilityRole="header" className="text-[22px] font-bold">
          {progress.completed} of {progress.total} done
        </Text>
        <View className="h-[8px] overflow-hidden rounded-full bg-muted" accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: progress.total, now: progress.completed }}>
          <View className="h-[8px] rounded-full bg-primary" style={{ width: `${Math.round(progress.share * 100)}%` }} />
        </View>
        <Text className="text-[13px] text-muted-foreground">Kept on this phone. Costs are typical ranges, not quotes.</Text>
      </View>

      {moveInItems.map((item) => {
        const checked = done.includes(item.id);
        const providers = services.filter((s) => s.category === item.service).length;
        return (
          <View key={item.id} className="gap-stack bg-card p-inset" style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={item.title}
              onPress={() => {
                tick();
                const next = toggleDone(done, item.id);
                setDone(next);
                void saveMoveIn(id, next);
              }}
              className="min-h-[48px] flex-row items-center gap-item active:opacity-70"
            >
              <SymbolView
                {...symbolProps(checked ? "checkmark.circle.fill" : "circle", { android: checked ? "check_circle" : "radio_button_unchecked" })}
                tintColor={checked ? colors.primary : colors.mutedForeground}
                size={26}
              />
              <View className="flex-1">
                <Text className={checked ? "text-[17px] font-semibold text-muted-foreground line-through" : "text-[17px] font-semibold"}>{item.title}</Text>
                <Text className="text-[13px] text-muted-foreground">{item.description}</Text>
                <Text className="text-[13px] text-muted-foreground">
                  {item.category} · {item.cost}
                </Text>
              </View>
            </Pressable>
            {providers > 0 && !checked ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Find ${item.service}`}
                onPress={() => {
                  setExplore({ segment: "Services", service: item.service, openResults: false });
                  beginVisit();
                  router.push("/explore-results");
                }}
                className="min-h-[44px] flex-row items-center justify-between rounded-control bg-primary/15 px-item active:opacity-70"
              >
                <Text className="text-[15px] font-semibold text-primary">
                  Find {item.service} ({providers})
                </Text>
                <SymbolView {...symbolProps("chevron.right")} tintColor={colors.primary} size={14} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

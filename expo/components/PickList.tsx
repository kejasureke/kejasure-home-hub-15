import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { hairline, space, useThemeColors } from "@/lib/theme";

/** A searchable list to pick one thing from; `first` is the "any" choice pinned on top. */
export function PickList({
  options,
  selected,
  first,
  placeholder,
  onPick,
}: {
  options: { value: string; label: string }[];
  selected: string;
  first: { value: string; label: string };
  placeholder: string;
  onPick: (value: string) => void;
}) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [first, ...options].filter((o) => !q || o.label.toLowerCase().includes(q));
  }, [first, options, query]);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={shown}
        keyExtractor={(item) => item.value || "any"}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: space.group + insets.bottom }}
        ListHeaderComponent={
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            accessibilityLabel={placeholder}
            autoCorrect={false}
            clearButtonMode="while-editing"
            className="mb-stack min-h-[48px] rounded-control bg-muted px-item text-[17px] text-foreground"
          />
        }
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: item.value === selected }}
            onPress={() => onPick(item.value)}
            className="min-h-[52px] flex-row items-center active:opacity-60"
            style={{ borderBottomWidth: index === shown.length - 1 ? 0 : hairline, borderBottomColor: colors.border }}
          >
            <Text className={item.value === selected ? "flex-1 text-[17px] font-semibold text-primary" : "flex-1 text-[17px]"}>{item.label}</Text>
            {item.value === selected ? <Text className="text-[17px] font-semibold text-primary">✓</Text> : null}
          </Pressable>
        )}
        ListEmptyComponent={<View className="py-group"><Text className="text-center text-[15px] text-muted-foreground">Nothing matches that.</Text></View>}
      />
    </KeyboardAvoidingView>
  );
}

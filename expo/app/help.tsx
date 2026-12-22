import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Socials } from "@/components/profile/Parts";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { contactChannels, searchFaqs } from "@/lib/help";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

type Tab = "faq" | "contact";

export default function HelpScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("faq");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const cantOpen = () => toast.show({ message: "That could not be opened on this phone." });
  const card = { borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border };

  const header = (
    <View className="gap-item pb-stack">
      <SegmentedControl
        options={[
          { label: "FAQs", value: "faq" },
          { label: "Contact", value: "contact" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "faq" ? (
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Search FAQs"
          accessibilityLabel="Search FAQs"
          returnKeyType="search"
          autoCorrect={false}
          className="min-h-[48px]"
        />
      ) : (
        <Text className="text-[15px] text-muted-foreground">Reach our support team through any of these channels:</Text>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {tab === "faq" ? (
        <FlatList
          data={searchFaqs(query)}
          keyExtractor={(item) => item.q}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.stack }}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px] font-semibold">No answer matches "{query.trim()}"</Text>
              <Pressable accessibilityRole="button" onPress={() => setTab("contact")} className="min-h-[44px] items-center justify-center active:opacity-70">
                <Text className="text-[15px] font-semibold text-primary">Contact support</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => {
            const expanded = open === item.q;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setOpen(expanded ? null : item.q)}
                className="gap-stack bg-card p-inset active:opacity-80"
                style={card}
              >
                <View className="min-h-[24px] flex-row items-center gap-item">
                  <Text className="flex-1 text-[15px] font-semibold">{item.q}</Text>
                  <SymbolView {...symbolProps(expanded ? "chevron.up" : "chevron.down")} tintColor={colors.mutedForeground} size={16} />
                </View>
                {expanded ? <Text className="text-[15px] leading-[22px] text-muted-foreground">{item.a}</Text> : null}
              </Pressable>
            );
          }}
        />
      ) : (
        <FlatList
          data={contactChannels}
          keyExtractor={(item) => item.label}
          contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.stack }}
          ListHeaderComponent={header}
          ListFooterComponent={
            <View className="pt-stack">
              <Socials title="Reach us on social" onFail={cantOpen} />
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`${item.label}, ${item.desc}`}
              onPress={() => {
                Linking.openURL(item.href).catch(cantOpen);
              }}
              className="min-h-[68px] flex-row items-center gap-item bg-card p-inset active:opacity-80"
              style={card}
            >
              <View className="flex-1">
                <Text className="text-[15px] font-semibold">{item.label}</Text>
                <Text className="text-[13px] text-muted-foreground">{item.desc}</Text>
                <Text className="text-[13px] text-muted-foreground">{item.detail}</Text>
              </View>
              <SymbolView {...symbolProps("arrow.up.right", { android: "open_in_new" })} tintColor={colors.mutedForeground} size={16} />
            </Pressable>
          )}
        />
      )}
    </KeyboardAvoidingView>
  );
}

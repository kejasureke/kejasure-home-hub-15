import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar, RolePill } from "@/components/chat/Avatar";
import { RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { reasonFor } from "@/lib/account";
import { listConversations, type ListConversationsOutput } from "@/lib/api.gen";
import { roleLabel } from "@/lib/chat";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Conversation = ListConversationsOutput["conversations"][number];

/** "New Message": pick someone you already have a chat with, as on the website. */
export default function NewMessageScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [contacts, setContacts] = useState<Conversation[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = () => {
    setFailure(null);
    listConversations()
      .then((result) => setContacts(result.conversations))
      .catch((error: unknown) => setFailure(reasonFor(error, "Your contacts could not be loaded.")));
  };
  useEffect(load, []);

  const q = search.trim().toLowerCase();
  const shown = (contacts ?? []).filter((c) => !q || c.otherName.toLowerCase().includes(q) || roleLabel(c.otherRole).includes(q));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item }}>
        <View className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-input px-item">
          <SymbolView {...symbolProps("magnifyingglass")} tintColor={colors.mutedForeground} size={16} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            autoFocus
            placeholder="Search contacts..."
            placeholderTextColor={colors.mutedForeground}
            accessibilityLabel="Search contacts"
            autoCorrect={false}
            className="min-h-[44px] flex-1 text-[15px] text-foreground"
          />
        </View>
      </View>
      {contacts === null ? (
        <View style={{ ...readable, padding: space.margin }}>
          {failure ? (
            <View className="items-center gap-item py-pause">
              <Text className="text-center text-[17px]">{failure}</Text>
              <Button onPress={load}>Retry</Button>
            </View>
          ) : (
            <RowSkeleton count={4} />
          )}
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Message ${item.otherName}`}
              onPress={() =>
                router.replace({
                  pathname: "/chat/[id]",
                  params: { id: item.id, name: item.otherName, role: item.otherRole, listing: item.listingTitle ?? "", verified: item.otherVerified ? "1" : "0" },
                })
              }
              className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
            >
              <Avatar name={item.otherName} size={40} />
              <View className="flex-1 gap-[2px]">
                <View className="flex-row items-center gap-inline">
                  <Text numberOfLines={1} className="shrink text-[17px] font-medium">
                    {item.otherName}
                  </Text>
                  {item.otherVerified ? <SymbolView {...symbolProps("checkmark.shield.fill", { android: "verified_user" })} tintColor={colors.primary} size={15} /> : null}
                </View>
                <View className="flex-row">
                  <RolePill role={roleLabel(item.otherRole)} />
                </View>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View className="items-center gap-stack py-pause">
              <SymbolView {...symbolProps("person.2")} tintColor={colors.mutedForeground} size={32} />
              <Text className="text-center text-[15px] text-muted-foreground">No contacts found</Text>
              {contacts.length === 0 ? (
                <Text className="text-center text-[13px] text-muted-foreground">A chat opens once a landlord, host or service provider accepts your request.</Text>
              ) : null}
            </View>
          }
        />
      )}
    </KeyboardAvoidingView>
  );
}

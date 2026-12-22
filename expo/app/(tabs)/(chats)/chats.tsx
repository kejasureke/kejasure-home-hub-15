import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar, RolePill } from "@/components/chat/Avatar";
import { RoundBubble } from "@/components/chat/RoundBubble";
import { Chip } from "@/components/Chip";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { EmptyState, HeaderActions } from "@/components/native";
import { RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { reasonFor, useSession } from "@/lib/account";
import { listConversations, type ListConversationsOutput } from "@/lib/api.gen";
import { chatFilters, chatTime, filterChats, roleLabel, type ChatFilter } from "@/lib/chat";
import { setMarkedUnread, useChatPrefs } from "@/lib/chat-prefs";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Conversation = ListConversationsOutput["conversations"][number];

function ChatRow({ chat, markedUnread, last }: { chat: Conversation; markedUnread: boolean; last: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const unread = chat.unread > 0 ? chat.unread : markedUnread ? 1 : 0;
  const role = roleLabel(chat.otherRole);
  const openActions = () =>
    router.push({ pathname: "/chat-actions", params: { id: chat.id, name: chat.otherName, about: chat.listingTitle ?? role, unread: markedUnread ? "1" : "0" } });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${chat.otherName}${unread > 0 ? `, ${unread} unread` : ""}`}
      accessibilityHint="Touch and hold for more"
      accessibilityActions={[{ name: "more", label: "More" }]}
      onAccessibilityAction={openActions}
      onLongPress={openActions}
      onPress={() => {
        if (markedUnread) setMarkedUnread(chat.id, false);
        router.push({
          pathname: "/chat/[id]",
          params: { id: chat.id, name: chat.otherName, role: chat.otherRole, listing: chat.listingTitle ?? "", verified: chat.otherVerified ? "1" : "0" },
        });
      }}
      className="min-h-[84px] flex-row items-center gap-item active:opacity-70"
    >
      <Avatar name={chat.otherName} />
      <View className="min-h-[84px] flex-1 justify-center gap-[3px] py-stack" style={{ borderBottomWidth: last ? 0 : hairline, borderBottomColor: colors.border }}>
        <View className="flex-row items-center gap-inline">
          <Text numberOfLines={1} className="shrink text-[17px] font-semibold">
            {chat.otherName}
          </Text>
          {chat.otherVerified ? <SymbolView {...symbolProps("checkmark.shield.fill", { android: "verified_user" })} tintColor={colors.primary} size={15} /> : null}
          <View className="flex-1" />
          <Text className={cn("text-[13px]", unread > 0 ? "font-semibold text-primary" : "text-muted-foreground")}>{chatTime(chat.lastAt)}</Text>
        </View>
        <View className="flex-row items-center gap-inline">
          <RolePill role={role} />
          {chat.listingTitle ? (
            <Text numberOfLines={1} className="flex-1 text-[13px] text-muted-foreground">
              · {chat.listingTitle}
            </Text>
          ) : null}
        </View>
        <View className="flex-row items-center gap-stack">
          <Text numberOfLines={1} className={cn("flex-1 text-[15px]", unread > 0 ? "font-medium text-foreground" : "text-muted-foreground")}>
            {chat.lastBody ?? "Say hello 👋🏿"}
          </Text>
          {unread > 0 ? (
            <View className="min-w-[22px] items-center rounded-full bg-primary px-[6px] py-[2px]">
              <Text className="text-[13px] font-bold text-primary-foreground">{unread > 9 ? "9+" : unread}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function ChatsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const prefs = useChatPrefs();
  const { session, loading: sessionLoading } = useSession();
  const [chats, setChats] = useState<Conversation[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ChatFilter>("all");
  const signedIn = session !== null;

  const load = useCallback(() => {
    setFailure(null);
    return listConversations()
      .then((result) => setChats(result.conversations))
      .catch((error: unknown) => setFailure(reasonFor(error, "Your chats could not be loaded.")));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) void load();
      else setChats(null);
    }, [signedIn, load]),
  );

  const shown = useMemo(
    () => filterChats(chats ?? [], { filter, search, archived: prefs.archived, markedUnread: prefs.unread }),
    [chats, filter, search, prefs],
  );
  const totalUnread = (chats ?? []).reduce((sum, c) => sum + c.unread, 0);

  const padding = {
    ...readable,
    paddingHorizontal: space.margin,
    paddingTop: space.stack,
    paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
  };

  if (sessionLoading) return <View style={padding}><RowSkeleton /></View>;

  if (!signedIn) {
    return (
      <EmptyState
        title="Sign in to see your messages"
        description="Chats with landlords, hosts and service pros will appear here."
        action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
      />
    );
  }

  if (failure && !chats) {
    return (
      <View className="flex-1 items-center justify-center gap-item px-margin">
        <Text className="text-center text-[17px]">{failure}</Text>
        <Button onPress={() => void load()}>Retry</Button>
      </View>
    );
  }

  if (!chats) return <View style={padding}><RowSkeleton /></View>;

  const header = (
    <View className="gap-item pb-stack">
      {totalUnread > 0 ? (
        <Text className="text-[15px] text-muted-foreground">
          {totalUnread} {totalUnread === 1 ? "unread message" : "unread messages"}
        </Text>
      ) : null}
      <View className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-input px-item">
        <SymbolView {...symbolProps("magnifyingglass")} tintColor={colors.mutedForeground} size={16} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search chats, people, properties..."
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Search chats"
          autoCorrect={false}
          className="min-h-[44px] flex-1 text-[15px] text-foreground"
        />
      </View>
      <View className="flex-row flex-wrap gap-stack">
        {chatFilters.map((f) => (
          <Chip
            key={f.key}
            label={f.key === "unread" && totalUnread > 0 ? `${f.label} ${totalUnread}` : f.label}
            accessibilityLabel={f.label}
            selected={filter === f.key}
            onPress={() => setFilter(f.key)}
          />
        ))}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <HeaderActions actions={[{ label: "New Message", icon: "plus", onPress: () => router.push("/new-message") }]} />
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => <ChatRow chat={item} markedUnread={prefs.unread.includes(item.id)} last={index === shown.length - 1} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load().finally(() => setRefreshing(false));
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={padding}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View className="items-center gap-stack py-pause">
            <RoundBubble color={colors.mutedForeground} size={40} />
            <Text className="text-center text-[17px] font-semibold">No conversations yet</Text>
            <Text className="text-center text-[15px] text-muted-foreground">Chats with landlords, hosts and service pros will appear here.</Text>
            {chats.length === 0 ? (
              <Button className="mt-item" onPress={() => router.navigate("/")}>
                Find a home
              </Button>
            ) : null}
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}

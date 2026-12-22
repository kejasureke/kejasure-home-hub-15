import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { EmptyState } from "@/components/native";
import { RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { initials, reasonFor, useSession } from "@/lib/account";
import { listConversations, type ListConversationsOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";

type Conversation = ListConversationsOutput["conversations"][number];

function chatTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("en-KE", { hour: "numeric", minute: "2-digit", hour12: true });
  }
  const days = (now.getTime() - date.getTime()) / 86400000;
  if (days < 2) return "Yesterday";
  if (days < 7) return date.toLocaleDateString("en-KE", { weekday: "short" });
  return date.toLocaleDateString("en-KE", { day: "numeric", month: "short" });
}

function ChatRow({ chat, last }: { chat: Conversation; last: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${chat.otherName}${chat.unread > 0 ? `, ${chat.unread} unread` : ""}`}
      onPress={() => router.push({ pathname: "/chat/[id]", params: { id: chat.id, name: chat.otherName } })}
      className="min-h-[72px] flex-row items-center gap-item active:opacity-70"
    >
      <View className="h-[48px] w-[48px] items-center justify-center rounded-full bg-muted">
        <Text className="text-[17px] font-semibold">{initials(chat.otherName)}</Text>
      </View>
      <View
        className="min-h-[72px] flex-1 justify-center gap-inline"
        style={{ borderBottomWidth: last ? 0 : hairline, borderBottomColor: colors.border }}
      >
        <View className="flex-row items-center gap-stack">
          <Text numberOfLines={1} className="shrink text-[17px] font-semibold">
            {chat.otherName}
          </Text>
          {chat.otherVerified ? (
            <SymbolView {...symbolProps("checkmark.seal.fill", { android: "verified" })} tintColor={colors.primary} size={16} />
          ) : null}
          <View className="flex-1" />
          <Text className="text-[13px] text-muted-foreground">{chatTime(chat.lastAt)}</Text>
        </View>
        <View className="flex-row items-center gap-stack">
          <Text numberOfLines={1} className="flex-1 text-[15px] text-muted-foreground">
            {chat.lastBody ?? chat.listingTitle ?? "No messages yet"}
          </Text>
          {chat.unread > 0 ? (
            <View className="min-w-[22px] items-center rounded-full bg-primary px-[6px] py-[2px]">
              <Text className="text-[13px] font-semibold text-primary-foreground">{chat.unread > 99 ? "99+" : chat.unread}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function ChatsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { session, loading: sessionLoading } = useSession();
  const [chats, setChats] = useState<Conversation[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const signedIn = session !== null;

  const load = useCallback(() => {
    setFailure(null);
    listConversations()
      .then((result) => setChats(result.conversations))
      .catch((error: unknown) => setFailure(reasonFor(error, "Your chats could not be loaded.")));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) load();
      else setChats(null);
    }, [signedIn, load]),
  );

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
        title="Sign in to see your chats"
        description="Chats open once a landlord, host or service provider accepts your request."
        action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
      />
    );
  }

  if (failure && !chats) {
    return (
      <View className="flex-1 items-center justify-center gap-item px-margin">
        <Text className="text-center text-[17px]">{failure}</Text>
        <Button onPress={load}>Retry</Button>
      </View>
    );
  }

  if (!chats) return <View style={padding}><RowSkeleton /></View>;

  if (chats.length === 0) {
    return (
      <EmptyState
        title="No chats yet"
        description="A chat opens here once a landlord, host or service provider accepts your request."
        action={{ label: "Find a home", onPress: () => router.navigate("/") }}
      />
    );
  }

  return (
    <FlatList
      data={chats}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => <ChatRow chat={item} last={index === chats.length - 1} />}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={padding}
    />
  );
}

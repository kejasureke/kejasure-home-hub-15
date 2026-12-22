import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { listMessages, markConversationRead, sendMessage, type ListMessagesOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";

type Message = ListMessagesOutput["messages"][number] & { sending?: boolean };

export default function ChatScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const pending = useRef(0);

  const load = useCallback(() => {
    listMessages({ id })
      .then((result) => {
        // A message still on its way out stays on screen until the server has it.
        if (pending.current === 0) setMessages(result.messages);
        setFailure(null);
        markConversationRead({ id }).catch(() => undefined);
      })
      .catch((error: unknown) => setFailure(reasonFor(error, "This chat could not be loaded.")));
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 5000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const send = () => {
    const body = draft.trim();
    if (!body) return;
    const localId = `local-${Date.now()}`;
    setDraft("");
    pending.current += 1;
    setMessages((list) => [...(list ?? []), { id: localId, body, mine: true, createdAt: new Date().toISOString(), sending: true }]);
    sendMessage({ id, body })
      .then((sent) => setMessages((list) => (list ?? []).map((m) => (m.id === localId ? sent : m))))
      .catch((error: unknown) => {
        setMessages((list) => (list ?? []).filter((m) => m.id !== localId));
        setDraft((current) => current || body);
        toast.show({ message: reasonFor(error, "Message not sent. Try again.") });
      })
      .finally(() => {
        pending.current -= 1;
      });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
    >
      <Stack.Screen options={{ title: name ?? "Chat" }} />
      {messages === null ? (
        <View className="flex-1 px-margin pt-inset" style={readable}>
          {failure ? (
            <View className="flex-1 items-center justify-center gap-item">
              <Text className="text-center text-[17px]">{failure}</Text>
              <Button onPress={load}>Retry</Button>
            </View>
          ) : (
            <RowSkeleton count={4} />
          )}
        </View>
      ) : (
        <FlatList
          // Newest at the bottom, and the list opens there.
          inverted
          data={[...messages].reverse()}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingVertical: space.inset, gap: space.stack }}
          renderItem={({ item }) => (
            <View className={item.mine ? "items-end" : "items-start"}>
              <View
                className={item.mine ? "max-w-[82%] rounded-control bg-primary px-item py-stack" : "max-w-[82%] rounded-control bg-muted px-item py-stack"}
                style={{ opacity: item.sending ? 0.6 : 1 }}
              >
                <Text className={item.mine ? "text-[17px] text-primary-foreground" : "text-[17px]"}>{item.body}</Text>
              </View>
            </View>
          )}
          ListFooterComponent={
            <Text className="pb-inset text-center text-[13px] text-muted-foreground">
              KejaSure does not collect rent or deposits. Never pay before you have viewed the home.
            </Text>
          }
          ListEmptyComponent={
            <Text className="py-group text-center text-[15px] text-muted-foreground">No messages yet. Say hello.</Text>
          }
        />
      )}
      <View
        className="flex-row items-end gap-stack px-margin pt-stack"
        style={{ paddingBottom: space.stack + insets.bottom, borderTopWidth: hairline, borderTopColor: colors.border }}
      >
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Message"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Message"
          multiline
          maxLength={2000}
          className="max-h-[120px] min-h-[44px] flex-1 rounded-control bg-muted px-item py-stack text-[17px] text-foreground"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          disabled={draft.trim() === ""}
          onPress={send}
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-40"
        >
          <SymbolView {...symbolProps("arrow.up")} tintColor={colors.primaryForeground} size={20} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

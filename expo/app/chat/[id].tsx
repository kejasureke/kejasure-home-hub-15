import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderActions } from "@/components/native";
import { RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { getConversationAccess, listMessages, markConversationRead, sendMessage, type ListMessagesOutput } from "@/lib/api.gen";
import { chipText, clock, dayLabel, firstUnreadIndex, quickChips, safetySignals } from "@/lib/chat";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";

type Message = ListMessagesOutput["messages"][number] & { sending?: boolean };
type Item = { key: string; message: Message } | { key: string; divider: string; unread?: boolean };

function Divider({ label, unread }: { label: string; unread?: boolean }) {
  const colors = useThemeColors();
  const line = { flex: 1, height: hairline, backgroundColor: unread ? colors.gold : colors.border };
  return (
    <View className="flex-row items-center gap-item py-stack">
      <View style={line} />
      <Text className="text-[13px] font-medium text-muted-foreground" style={unread ? { color: colors.gold, fontWeight: "700" } : undefined}>
        {label}
      </Text>
      <View style={line} />
    </View>
  );
}

function Bubble({ message, onReport }: { message: Message; onReport: () => void }) {
  const colors = useThemeColors();
  const ink = message.mine ? colors.primaryForeground : colors.mutedForeground;
  return (
    <View className={message.mine ? "items-end" : "items-start"}>
      <View className={message.mine ? "max-w-[82%] rounded-control bg-primary px-item py-stack" : "max-w-[82%] rounded-control bg-muted px-item py-stack"}>
        {message.hidden ? (
          <Text className={message.mine ? "text-[15px] italic text-primary-foreground" : "text-[15px] italic text-muted-foreground"}>
            This message was removed by KejaSure moderation.
          </Text>
        ) : (
          <>
            <Text className={message.mine ? "text-[17px] text-primary-foreground" : "text-[17px]"}>{message.body}</Text>
            {message.flagged ? (
              <View className="flex-row items-start gap-inline pt-inline">
                <SymbolView {...symbolProps("exclamationmark.shield.fill", { android: "gpp_maybe" })} tintColor={message.mine ? colors.primaryForeground : colors.destructive} size={13} />
                <Text className="flex-1 text-[13px] font-semibold" style={{ color: message.mine ? colors.primaryForeground : colors.destructive }}>
                  {message.mine ? "Flagged: KejaSure never handles deposits or viewing fees." : "Caution: never pay a deposit or viewing fee before seeing the home in person."}
                </Text>
              </View>
            ) : null}
          </>
        )}
        <View className={message.mine ? "flex-row items-center justify-end gap-inline pt-[2px]" : "flex-row items-center gap-inline pt-[2px]"}>
          <Text className="text-[13px]" style={{ color: ink, opacity: message.mine ? 0.8 : 1 }}>
            {clock(message.createdAt)}
          </Text>
          {message.mine && message.sending ? <ActivityIndicator size="small" color={ink} style={{ transform: [{ scale: 0.6 }] }} /> : null}
          {message.mine && !message.sending ? (
            <View className="flex-row items-center gap-[2px]" accessible accessibilityLabel={message.read ? "Seen" : "Sent"}>
              <SymbolView {...symbolProps("checkmark", { android: message.read ? "done_all" : "check" })} tintColor={ink} size={12} />
              {message.read ? <Text className="text-[13px] text-primary-foreground">Seen</Text> : null}
            </View>
          ) : null}
        </View>
      </View>
      {!message.mine && !message.hidden ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Report message" onPress={onReport} className="min-h-[44px] justify-center active:opacity-70">
          <Text className="text-[13px] text-muted-foreground underline">Report</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function ChatScreen() {
  const { id, name, role, listing } = useLocalSearchParams<{ id: string; name?: string; role?: string; listing?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [accepted, setAccepted] = useState<boolean | null>(null);
  const [safetyDismissed, setSafetyDismissed] = useState(false);
  const [draft, setDraft] = useState("");
  const pending = useRef(0);
  const ticks = useRef(0);

  const load = useCallback(() => {
    listMessages({ id })
      .then((result) => {
        // A message still on its way out stays on screen until the server has it.
        if (pending.current === 0) setMessages(result.messages);
        setFailure(null);
        markConversationRead({ id }).catch(() => undefined);
      })
      .catch((error: unknown) => setFailure(reasonFor(error, "This chat could not be loaded.")));
    // Whether the booking is accepted changes rarely: ask on opening and every 15 seconds after.
    if (ticks.current % 3 === 0) {
      getConversationAccess({ id })
        .then((result) => setAccepted(result.accepted))
        .catch(() => undefined);
    }
    ticks.current += 1;
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      ticks.current = 0;
      load();
      const timer = setInterval(load, 5000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const send = () => {
    const body = draft.trim();
    if (!body || !accepted) return;
    const localId = `local-${Date.now()}`;
    setDraft("");
    pending.current += 1;
    setMessages((list) => [...(list ?? []), { id: localId, body, mine: true, createdAt: new Date().toISOString(), flagged: false, hidden: false, read: false, sending: true }]);
    sendMessage({ id, body })
      .then((sent) => setMessages((list) => (list ?? []).map((m) => (m.id === localId ? sent : m))))
      .catch((error: unknown) => {
        setMessages((list) => (list ?? []).filter((m) => m.id !== localId));
        setDraft((current) => current || body);
        const reason = reasonFor(error, "Message not sent. Try again.");
        toast.show({ message: /message_blocked/.test(reason) ? "Message not sent. Abusive or threatening language isn't allowed on KejaSure." : reason });
      })
      .finally(() => {
        pending.current -= 1;
      });
  };

  const items = useMemo<Item[]>(() => {
    const list = messages ?? [];
    const unreadAt = firstUnreadIndex(list);
    const out: Item[] = [];
    let day = "";
    list.forEach((message, i) => {
      const label = dayLabel(message.createdAt);
      if (label !== day) {
        day = label;
        out.push({ key: `day-${message.id}`, divider: label });
      }
      if (i === unreadAt) out.push({ key: "unread", divider: "Unread messages", unread: true });
      out.push({ key: message.id, message });
    });
    // Newest at the bottom, and the list opens there.
    return out.reverse();
  }, [messages]);
  const signals = safetyDismissed ? [] : safetySignals(messages ?? []);
  const locked = accepted === false;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
    >
      <Stack.Screen options={{ title: name ?? "Chat" }} />
      <HeaderActions actions={[{ label: "Reveal Phone Number", icon: "phone", onPress: () => router.push({ pathname: "/chat-phone", params: { id, name: name ?? "" } }) }]} />
      {listing ? (
        <View className="flex-row items-center gap-stack bg-primary/10 px-margin py-stack">
          <Text className="text-[13px]">🏠</Text>
          <Text numberOfLines={1} className="flex-1 text-[13px] font-medium">
            Re: {listing}
          </Text>
        </View>
      ) : null}
      {signals.length > 0 ? (
        <View className="flex-row items-start gap-stack px-margin py-stack" style={{ borderBottomWidth: hairline, borderBottomColor: colors.destructive }}>
          <View className="pt-[2px]">
            <SymbolView {...symbolProps("exclamationmark.shield.fill", { android: "gpp_maybe" })} tintColor={colors.destructive} size={16} />
          </View>
          <View className="flex-1 gap-[2px]">
            <Text className="text-[13px] font-bold text-destructive">Careful with this chat</Text>
            {signals.map((s) => (
              <Text key={s.kind} className="text-[13px] text-muted-foreground">
                • {s.label}
              </Text>
            ))}
            <Text className="text-[13px] text-muted-foreground">
              KejaSure never handles rent or deposits. Keep chatting here and view the place before you agree to anything.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss warning"
            onPress={() => setSafetyDismissed(true)}
            className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
          >
            <SymbolView {...symbolProps("xmark")} tintColor={colors.mutedForeground} size={14} />
          </Pressable>
        </View>
      ) : null}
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
          inverted
          data={items}
          keyExtractor={(item) => item.key}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingVertical: space.inset, gap: space.stack }}
          renderItem={({ item }) =>
            "message" in item ? (
              <Bubble
                message={item.message}
                onReport={() => router.push({ pathname: "/report-message", params: { id: item.message.id, text: item.message.body.slice(0, 160) } })}
              />
            ) : (
              <Divider label={item.divider} unread={item.unread} />
            )
          }
          ListFooterComponent={
            <Text className="pb-inset text-center text-[13px] text-muted-foreground">
              KejaSure does not collect rent or deposits. Never pay before you have viewed the home.
            </Text>
          }
          ListEmptyComponent={<Text className="py-group text-center text-[15px] text-muted-foreground">Say hello 👋🏿</Text>}
        />
      )}
      {locked ? (
        <Text className="px-margin py-stack text-center text-[13px] text-muted-foreground" style={{ borderTopWidth: hairline, borderTopColor: colors.border }}>
          Chat unlocks once your booking request is accepted.
        </Text>
      ) : null}
      {accepted ? (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}>
            {quickChips(role ?? "").map((chip) => (
              <Pressable key={chip} accessibilityRole="button" accessibilityLabel={chipText(chip)} onPress={() => setDraft(chipText(chip))} className="min-h-[44px] justify-center active:opacity-70">
                <View className="rounded-full bg-primary/15 px-item py-stack">
                  <Text className="text-[13px] font-medium text-primary">{chip}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
      <View
        className="flex-row items-end gap-stack px-margin pt-stack"
        style={{ paddingBottom: space.stack + insets.bottom, borderTopWidth: locked ? 0 : hairline, borderTopColor: colors.border }}
      >
        <TextInput
          value={draft}
          onChangeText={setDraft}
          editable={accepted === true}
          placeholder="Type a message..."
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Message"
          multiline
          maxLength={2000}
          className="max-h-[120px] min-h-[44px] flex-1 rounded-control bg-muted px-item py-stack text-[17px] text-foreground"
          style={{ opacity: accepted ? 1 : 0.5 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          disabled={draft.trim() === "" || !accepted}
          onPress={send}
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-40"
        >
          <SymbolView {...symbolProps("paperplane.fill")} tintColor={colors.primaryForeground} size={18} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

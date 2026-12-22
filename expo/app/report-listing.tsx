import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { reportListing } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { reportReasons } from "@/lib/notices";
import { hairline, space, useThemeColors } from "@/lib/theme";

export default function ReportListingScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [reason, setReason] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: space.margin, justifyContent: "center", gap: space.item }}>
        <Text accessibilityRole="header" className="text-center text-[22px] font-bold">
          Report sent
        </Text>
        <Text className="text-center text-[17px] text-muted-foreground">Your report has been sent to KejaSure for review.</Text>
        <Text className="text-center text-[15px] text-muted-foreground">Confirmed violations may result in content removal or account restrictions.</Text>
        <Button className="mt-item" onPress={() => router.back()}>
          Done
        </Button>
      </View>
    );
  }

  const send = () => {
    if (!reason) return;
    setSending(true);
    reportListing({ listingId: id, reason, ...(notes.trim() ? { notes: notes.trim() } : {}) })
      .then(() => {
        success();
        setSent(true);
      })
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "Your report could not be sent. Try again.") }))
      .finally(() => setSending(false));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
      >
        {title ? <Text className="text-[15px] text-muted-foreground">{title}</Text> : null}
        <Text accessibilityRole="header" className="text-[17px] font-semibold">
          What's wrong with this listing?
        </Text>
        <View>
          {reportReasons.map((r, index) => (
            <Pressable
              key={r.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: reason === r.id }}
              onPress={() => setReason(r.id)}
              className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
              style={{ borderBottomWidth: index === reportReasons.length - 1 ? 0 : hairline, borderBottomColor: colors.border }}
            >
              <View className="flex-1">
                <Text className={reason === r.id ? "text-[17px] font-semibold text-primary" : "text-[17px]"}>{r.label}</Text>
                <Text className="text-[13px] text-muted-foreground">{r.detail}</Text>
              </View>
              {reason === r.id ? <Text className="text-[17px] font-semibold text-primary">✓</Text> : null}
            </Pressable>
          ))}
        </View>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Add details (optional)"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Details"
          multiline
          maxLength={1000}
          textAlignVertical="top"
          className="min-h-[96px] rounded-control bg-muted p-item text-[17px] text-foreground"
        />
        <Button disabled={!reason || sending} className={!reason || sending ? "opacity-50" : ""} onPress={send}>
          {sending ? "Sending…" : "Send report"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

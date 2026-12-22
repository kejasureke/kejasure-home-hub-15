import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { RatingInput } from "@/components/ui/RatingInput";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { createListingReview } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

const words = ["Tap a star to rate", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const send = () => {
    setSending(true);
    createListingReview({ listingId: id, rating, body: body.trim() })
      .then(() => {
        success();
        toast.show({ message: "Review posted" });
        router.back();
      })
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "Your review could not be posted. Try again.") }))
      .finally(() => setSending(false));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.inset }}>
        {title ? <Text className="text-[15px] text-muted-foreground">{title}</Text> : null}
        <View className="items-center gap-stack">
          <RatingInput value={rating} onChange={setRating} accessibilityLabel="Overall rating" size={40} tint={colors.gold} />
          <Text className="text-[15px] text-muted-foreground">{words[rating] ?? words[0]}</Text>
        </View>
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="What was it like? (optional)"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Your review"
          multiline
          maxLength={1000}
          textAlignVertical="top"
          className="min-h-[120px] rounded-control bg-muted p-item text-[17px] text-foreground"
        />
        <Text className="text-[13px] text-muted-foreground">Reviews are public and can't name people or share phone numbers.</Text>
        <Button disabled={rating === 0 || sending} className={rating === 0 || sending ? "opacity-50" : ""} onPress={send}>
          {sending ? "Posting…" : "Post review"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

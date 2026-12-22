import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Row } from "@/components/Row";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reportMessage } from "@/lib/api.gen";
import { reportReasons } from "@/lib/chat";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

export default function ReportMessageScreen() {
  const { id, text } = useLocalSearchParams<{ id: string; text?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [sending, setSending] = useState(false);

  const send = (reason: string) => {
    if (sending) return;
    setSending(true);
    reportMessage({ id, reason })
      .then(() => {
        toast.show({ message: "Report sent. Your report has been sent to KejaSure for review." });
        router.back();
      })
      .catch(() => {
        setSending(false);
        toast.show({ message: "Couldn't send report" });
      });
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}>
      {text ? (
        <Text numberOfLines={2} className="pb-item text-[15px] text-muted-foreground">
          “{text}”
        </Text>
      ) : null}
      {reportReasons.map((reason, i) => (
        <Row key={reason} label={reason} last={i === reportReasons.length - 1} onPress={() => send(reason)} />
      ))}
    </ScrollView>
  );
}

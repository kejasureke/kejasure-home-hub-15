import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Row } from "@/components/Row";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { setArchived, setMarkedUnread } from "@/lib/chat-prefs";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

/** What touch-and-hold on a chat offers; both actions stay on this phone. */
export default function ChatActionsScreen() {
  const { id, name, about, unread } = useLocalSearchParams<{ id: string; name: string; about?: string; unread?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const marked = unread === "1";

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, ...readable, padding: space.margin, paddingBottom: insets.bottom + space.margin }}>
      <Text className="text-[20px] font-bold" numberOfLines={1}>
        {name}
      </Text>
      {about ? (
        <Text className="pb-item text-[15px] text-muted-foreground" numberOfLines={1}>
          {about}
        </Text>
      ) : null}
      <Row
        label={marked ? "Mark as read" : "Mark as unread"}
        onPress={() => {
          setMarkedUnread(id, !marked);
          toast.show({ message: marked ? "Marked as read" : "Marked as unread" });
          router.back();
        }}
      />
      <Row
        label="Archive"
        last
        onPress={() => {
          setArchived(id, true);
          toast.show({ message: "Chat archived", action: { label: "Undo", onPress: () => setArchived(id, false) } });
          router.back();
        }}
      />
    </View>
  );
}

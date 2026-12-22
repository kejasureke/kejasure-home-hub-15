import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { reasonFor } from "@/lib/account";
import { getConversationAccess, revealConversationPhone } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

/** "Reveal Phone Number": the number shows only after an accepted booking, and only when asked for. */
export default function ChatPhoneScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [accepted, setAccepted] = useState<boolean | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    getConversationAccess({ id })
      .then((result) => setAccepted(result.accepted))
      .catch(() => setAccepted(false));
  }, [id]);

  const reveal = () => {
    setBusy(true);
    setNote(null);
    revealConversationPhone({ id })
      .then((result) => {
        if (result.phone) setPhone(result.phone);
        else setNote("No phone number is available for this booking yet.");
      })
      .catch((error: unknown) => setNote(reasonFor(error, "The number could not be loaded. Try again.")))
      .finally(() => setBusy(false));
  };

  const box = { borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border };
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group, gap: space.item }}>
      <View className="items-center gap-stack pb-stack">
        <View className="h-[64px] w-[64px] items-center justify-center rounded-full bg-primary">
          <SymbolView {...symbolProps("phone.fill")} tintColor={colors.primaryForeground} size={28} />
        </View>
        <Text className="text-center text-[15px] text-muted-foreground">Contact {name || "this person"} directly</Text>
      </View>
      {phone ? (
        <View className="items-center gap-item bg-card p-inset" style={box}>
          <Text selectable className="text-[22px] font-bold">
            {phone}
          </Text>
          <Button className="self-stretch" onPress={() => void Linking.openURL(`tel:${phone}`)}>
            Call
          </Button>
          <Text className="text-center text-[13px] text-muted-foreground">
            Keep booking updates in KejaSure — only in-app connections count towards reviews and trust.
          </Text>
        </View>
      ) : (
        <View className="bg-card p-inset" style={box}>
          <Text className="text-center text-[15px] text-muted-foreground">Phone numbers unlock only after an accepted booking.</Text>
        </View>
      )}
      <View className="gap-stack bg-card p-inset" style={box}>
        <View className="flex-row items-center gap-stack">
          <SymbolView {...symbolProps("exclamationmark.shield.fill", { android: "gpp_maybe" })} tintColor={colors.destructive} size={18} />
          <Text className="flex-1 text-[15px] font-bold">Before you share your number</Text>
        </View>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          Keep the conversation here. KejaSure never handles rent or deposits, and only in-app bookings count towards reviews, ratings and your trust level.
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">Never send money before viewing the place in person.</Text>
      </View>
      {note ? <Text className="text-center text-[15px] text-destructive">{note}</Text> : null}
      {phone ? null : (
        <Button disabled={!accepted || busy} className="disabled:opacity-50" onPress={reveal}>
          {accepted ? "✓ Reveal Number (Booking Accepted)" : "Unlocks once a booking is accepted"}
        </Button>
      )}
      <Button variant="tinted" onPress={() => router.back()}>
        {phone ? "Done" : "Cancel"}
      </Button>
    </ScrollView>
  );
}

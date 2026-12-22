import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { listBlockedPeople, unblockPerson, type ListBlockedPeopleOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { refreshLiveHomes } from "@/lib/listings";
import { hairline, space, useThemeColors } from "@/lib/theme";

type Block = ListBlockedPeopleOutput["blocks"][number];

export default function BlockedScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    listBlockedPeople()
      .then((result) => setBlocks(result.blocks))
      .catch(() => setFailed(true));
  }, []);
  useFocusEffect(load);

  const unblock = (block: Block) => {
    const before = blocks ?? [];
    setBlocks(before.filter((b) => b.id !== block.id));
    unblockPerson({ id: block.id })
      .then(() => {
        toast.show({ message: "Unblocked" });
        void refreshLiveHomes();
      })
      .catch((error: unknown) => {
        setBlocks(before);
        toast.show({ message: reasonFor(error, "Could not unblock. Try again.") });
      });
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={blocks ?? []}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom }}
      ListHeaderComponent={
        <Text className="pb-item text-[15px] text-muted-foreground">
          People you block can't message you or send you requests, and their listings are hidden from you.
        </Text>
      }
      ListEmptyComponent={
        blocks === null && !failed ? (
          <RowSkeleton count={3} />
        ) : failed ? (
          <View className="gap-stack pt-group">
            <Text className="text-center text-[17px]">Your blocked list could not be loaded.</Text>
            <Button variant="tinted" onPress={load}>
              Retry
            </Button>
          </View>
        ) : (
          <Text className="pt-group text-center text-[17px]">You haven't blocked anyone.</Text>
        )
      }
      renderItem={({ item, index }) => (
        <View
          className="min-h-[60px] flex-row items-center gap-item"
          style={{ borderBottomWidth: index === (blocks?.length ?? 0) - 1 ? 0 : hairline, borderBottomColor: colors.border }}
        >
          <View className="flex-1">
            <Text className="text-[17px]">Blocked user {index + 1}</Text>
            <Text className="text-[13px] text-muted-foreground">
              {new Date(item.blockedAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Unblock blocked user ${index + 1}`} onPress={() => unblock(item)} className="min-h-[44px] min-w-[44px] items-center justify-center px-stack active:opacity-60">
            <Text className="text-[15px] font-semibold text-primary">Unblock</Text>
          </Pressable>
        </View>
      )}
    />
  );
}

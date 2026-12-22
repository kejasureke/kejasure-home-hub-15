import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor, signOut } from "@/lib/account";
import { deleteMyAccount } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

export default function DeleteAccountScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const remove = () => {
    setBusy(true);
    setProblem(null);
    deleteMyAccount({ confirm: "DELETE" })
      .then(() => signOut().catch(() => undefined))
      .then(() => {
        toast.show({ message: "Your account was deleted" });
        leave();
      })
      .catch((error: unknown) => {
        setProblem(reasonFor(error, "Your account could not be deleted. Nothing was removed; try again."));
        setBusy(false);
      });
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
    >
      <Text className="text-[17px]">
        This permanently removes your profile, requests, chats, saved searches and uploads. It cannot be undone.
      </Text>
      <Text className="text-[15px] text-muted-foreground">
        Some records may be kept where the law requires it, as the Privacy policy explains.
      </Text>
      {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={remove}
        className="mt-group min-h-[48px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80 disabled:opacity-50"
      >
        <Text className="text-[17px] font-semibold text-destructive-foreground">
          {busy ? "Deleting…" : "Delete my account permanently"}
        </Text>
      </Pressable>
      <Button variant="ghost" disabled={busy} onPress={leave}>
        Keep my account
      </Button>
    </ScrollView>
  );
}

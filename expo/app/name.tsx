import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { reasonFor } from "@/lib/account";
import { getMyProfile, updateMyName } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { hasFirstAndLast } from "@/lib/profile";
import { space, useThemeColors } from "@/lib/theme";

export default function NameScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    getMyProfile()
      .then((profile) => setName((current) => current || (profile.fullName ?? "")))
      .catch(() => undefined);
  }, []);

  const save = () => {
    const clean = name.trim();
    if (!hasFirstAndLast(clean)) {
      setProblem("Enter your first and last name.");
      return;
    }
    setBusy(true);
    setProblem(null);
    updateMyName({ fullName: clean })
      .then(() => (router.canGoBack() ? router.back() : router.replace("/")))
      .catch((error: unknown) => setProblem(reasonFor(error, "Your name could not be saved. Try again.")))
      .finally(() => setBusy(false));
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
      >
        <Text className="text-[17px] text-muted-foreground">
          Use your real first and last name — it can't be changed later. Landlords, hosts and service providers see your first
          name when you send a request.
        </Text>
        <Input
          value={name}
          onChangeText={setName}
          placeholder="First and last name"
          accessibilityLabel="Full name"
          textContentType="name"
          autoComplete="name"
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={save}
          className="mt-stack min-h-[52px] text-[20px]"
        />
        {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
        <Button className="mt-stack" disabled={busy} onPress={save}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

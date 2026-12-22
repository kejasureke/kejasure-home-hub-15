import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Row } from "@/components/Row";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { removeMyPhoto, setMyPhoto } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { photoPickerAvailable, pickProfilePhoto } from "@/lib/photo-picker";
import { space, useThemeColors } from "@/lib/theme";

/** Where the profile photo is taken, chosen or removed; Profile reloads it on return. */
export default function ProfilePhotoScreen() {
  const { has } = useLocalSearchParams<{ has?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const choose = async (source: "camera" | "library") => {
    if (busy) return;
    setProblem(null);
    const result = await pickProfilePhoto(source);
    if (!("photo" in result)) {
      if (result.reason) setProblem(result.reason);
      return;
    }
    setBusy("Saving your photo…");
    try {
      await setMyPhoto({ base64: result.photo.base64, contentType: "image/jpeg" });
      toast.show({ message: "Profile photo updated" });
      router.back();
    } catch (error) {
      setProblem(reasonFor(error, "Your photo could not be saved. Try again."));
      setBusy(null);
    }
  };

  const remove = async () => {
    if (busy) return;
    setProblem(null);
    setBusy("Removing your photo…");
    try {
      await removeMyPhoto();
      toast.show({ message: "Profile photo removed" });
      router.back();
    } catch (error) {
      setProblem(reasonFor(error, "Your photo could not be removed. Try again."));
      setBusy(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, ...readable, padding: space.margin, paddingBottom: insets.bottom + space.margin }}>
      <Text className="pb-item text-[15px] text-muted-foreground">
        A clear photo of your face helps landlords, hosts and tenants know who they are dealing with.
      </Text>
      {!photoPickerAvailable ? (
        <Text className="text-[17px]">Profile photos need the latest version of the app.</Text>
      ) : busy ? (
        <View className="min-h-[52px] flex-row items-center gap-item">
          <ActivityIndicator color={colors.primary} />
          <Text className="flex-1 text-[17px]">{busy}</Text>
        </View>
      ) : (
        <>
          <Row label="Take photo" onPress={() => void choose("camera")} />
          <Row label="Choose from library" last={has !== "1"} onPress={() => void choose("library")} />
          {has === "1" ? <Row label="Remove photo" destructive last onPress={() => void remove()} /> : null}
        </>
      )}
      {problem ? (
        <Text accessibilityRole="alert" className="pt-item text-[15px] text-destructive">
          {problem}
        </Text>
      ) : null}
    </View>
  );
}

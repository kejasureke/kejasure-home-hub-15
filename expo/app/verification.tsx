import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { reasonFor, useSession } from "@/lib/account";
import { getMyVerification, submitVerification, type GetMyVerificationOutput } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { takePhoto, type PickedPhoto } from "@/lib/photo-picker";
import { useMode } from "@/lib/role";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { documentsFor, kindForMode, missingStep, selfieTips, statusLine, type DocumentType } from "@/lib/verification";

type Slot = "front" | "back" | "selfie";

function PhotoStep({ label, hint, photo, onPress, problem }: { label: string; hint: string; photo: PickedPhoto | undefined; onPress: () => void; problem: string | null }) {
  const colors = useThemeColors();
  return (
    <View className="gap-stack">
      <View className="flex-row items-center gap-item">
        {photo ? (
          <Image source={{ uri: photo.uri }} contentFit="cover" style={{ width: 64, height: 64, borderRadius: radius.control, backgroundColor: colors.muted }} />
        ) : (
          <View className="h-[64px] w-[64px] bg-muted" style={{ borderRadius: radius.control }} />
        )}
        <View className="flex-1">
          <Text className="text-[17px] font-semibold">{label}</Text>
          <Text className="text-[13px] text-muted-foreground">{photo ? "Added" : hint}</Text>
        </View>
        <Button variant="tinted" accessibilityLabel={`${photo ? "Retake" : "Take"} ${label.toLowerCase()}`} onPress={onPress}>
          {photo ? "Retake" : "Take photo"}
        </Button>
      </View>
      {problem ? (
        <Text accessibilityRole="alert" className="text-[13px] text-destructive">
          {problem}
        </Text>
      ) : null}
    </View>
  );
}

export default function VerificationScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const mode = useMode();
  const kind = kindForMode(mode);
  const { session, loading: sessionLoading } = useSession();
  const signedIn = session !== null;
  const [state, setState] = useState<GetMyVerificationOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [document, setDocument] = useState<DocumentType | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [photos, setPhotos] = useState<Partial<Record<Slot, PickedPhoto>>>({});
  const [photoProblem, setPhotoProblem] = useState<{ slot: Slot; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    getMyVerification()
      .then(setState)
      .catch(() => setFailed(true));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) load();
    }, [signedIn, load]),
  );

  if (!sessionLoading && !signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        <EmptyState title="Sign in to get verified" description="Verification belongs to your account." action={{ label: "Sign in", onPress: () => router.push("/sign-in") }} />
      </View>
    );
  }

  if (mode === "tenant") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        <EmptyState
          title="You're verified"
          description="Tenants only verify their phone number, which you did when you signed in. Landlords, agencies, hosts and service providers verify an ID or a business."
          action={{ label: "Done", onPress: () => router.back() }}
        />
      </View>
    );
  }

  if (state === null) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: space.margin, gap: space.item }}>
        {failed ? (
          <>
            <Text className="text-[17px]">Your verification status could not be loaded.</Text>
            <Button variant="tinted" onPress={load}>
              Retry
            </Button>
          </>
        ) : (
          <View accessibilityLabel="Loading" className="gap-item">
            <View className="h-[72px] bg-muted" style={{ borderRadius: radius.card }} />
            <View className="h-[160px] bg-muted" style={{ borderRadius: radius.card }} />
          </View>
        )}
      </View>
    );
  }

  const status = statusLine(kind, kind === "business" ? state.businessVerified : state.idVerified, state.checks);
  const card = { borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border } as const;
  const statusCard = (
    <View className="gap-inline bg-card p-inset" style={card}>
      <Text className="text-[13px] font-bold uppercase text-muted-foreground">{kind === "business" ? "Business verification" : "ID verification"}</Text>
      <Text className={status.tone === "done" ? "text-[17px] font-semibold text-primary" : status.tone === "failed" ? "text-[17px] text-destructive" : "text-[17px]"}>
        {sent ?? status.text}
      </Text>
    </View>
  );

  // Nothing more to send while a check is approved or still being reviewed.
  if (status.tone === "done" || status.tone === "waiting" || sent) {
    return (
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}>
        {statusCard}
        {status.tone === "done" ? null : (
          <Text className="text-[15px] text-muted-foreground">You can keep using the app meanwhile. Review times vary; the outcome shows here and in your notifications.</Text>
        )}
        <Button variant="tinted" onPress={() => router.back()}>
          Done
        </Button>
      </ScrollView>
    );
  }

  const missing = missingStep({
    kind,
    document,
    firstName,
    lastName,
    idNumber,
    front: photos.front !== undefined,
    back: photos.back !== undefined,
    selfie: photos.selfie !== undefined,
  });

  const snap = (slot: Slot) => {
    setPhotoProblem(null);
    void takePhoto(slot === "selfie").then((result) => {
      if ("photo" in result) setPhotos((current) => ({ ...current, [slot]: result.photo }));
      else if (result.reason) setPhotoProblem({ slot, text: result.reason });
    });
  };

  const send = () => {
    if (missing || !document || !photos.front || !photos.selfie) return;
    setSending(true);
    setProblem(null);
    submitVerification({
      kind,
      document,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(kind === "id" ? { idNumber: idNumber.trim() } : {}),
      selfie: photos.selfie.base64,
      front: photos.front.base64,
      ...(document === "national_id" && photos.back ? { back: photos.back.base64 } : {}),
    })
      .then((result) => {
        success();
        setPhotos({});
        if (result.status === "rejected") {
          setProblem("We couldn't verify your identity. This could be due to poor image quality or a mismatch. Please try again.");
          load();
          return;
        }
        setSent(result.status === "approved" ? (kind === "business" ? "Business Verified" : "ID Verified") : "Your documents are under review. No identity badge is granted until approval.");
      })
      .catch((error: unknown) => setProblem(reasonFor(error, "Your documents could not be sent. Try again.")))
      .finally(() => setSending(false));
  };

  const documentName = document ? (documentsFor[kind].find((d) => d.type === document)?.label ?? "document") : "document";

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group, gap: space.item }}>
        {statusCard}

        <Text accessibilityRole="header" className="pt-stack text-[17px] font-semibold">
          {kind === "id" ? "Choose a valid government-issued ID" : "Choose a business registration document"}
        </Text>
        <View>
          {documentsFor[kind].map((d, index, list) => (
            <Pressable
              key={d.type}
              accessibilityRole="radio"
              accessibilityState={{ selected: document === d.type }}
              onPress={() => setDocument(d.type)}
              className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
              style={{ borderBottomWidth: index === list.length - 1 ? 0 : hairline, borderBottomColor: colors.border }}
            >
              <View className="flex-1">
                <Text className={document === d.type ? "text-[17px] font-semibold text-primary" : "text-[17px]"}>{d.label}</Text>
                <Text className="text-[13px] text-muted-foreground">{d.desc}</Text>
              </View>
              {document === d.type ? <Text className="text-[17px] font-semibold text-primary">✓</Text> : null}
            </Pressable>
          ))}
        </View>

        <Text accessibilityRole="header" className="pt-stack text-[17px] font-semibold">
          {kind === "business" ? "Director's name" : "Your name, as on the document"}
        </Text>
        <Input value={firstName} onChangeText={setFirstName} placeholder="First name" accessibilityLabel="First name" autoCapitalize="words" textContentType="givenName" maxLength={80} />
        <Input value={lastName} onChangeText={setLastName} placeholder="Last name" accessibilityLabel="Last name" autoCapitalize="words" textContentType="familyName" maxLength={80} />
        {kind === "id" ? (
          <Input
            value={idNumber}
            onChangeText={setIdNumber}
            placeholder={document === "passport" ? "Passport number" : "ID number"}
            accessibilityLabel="ID number"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={40}
          />
        ) : null}

        <Text accessibilityRole="header" className="pt-stack text-[17px] font-semibold">
          Photos
        </Text>
        <PhotoStep
          label={kind === "business" ? "Document" : "Front of ID"}
          hint={`Take a clear photo of your ${documentName}`}
          photo={photos.front}
          onPress={() => snap("front")}
          problem={photoProblem?.slot === "front" ? photoProblem.text : null}
        />
        {document === "national_id" ? (
          <PhotoStep label="Back of ID" hint="Turn the card over" photo={photos.back} onPress={() => snap("back")} problem={photoProblem?.slot === "back" ? photoProblem.text : null} />
        ) : null}
        <PhotoStep
          label={kind === "business" ? "Director selfie" : "Selfie"}
          hint="Take a selfie to match with your ID photo"
          photo={photos.selfie}
          onPress={() => snap("selfie")}
          problem={photoProblem?.slot === "selfie" ? photoProblem.text : null}
        />
        <View className="gap-inline rounded-control bg-muted p-item">
          {selfieTips.map((tip) => (
            <Text key={tip} className="text-[13px] text-muted-foreground">
              • {tip}
            </Text>
          ))}
        </View>
        <Text className="text-[13px] text-muted-foreground">
          Your documents and selfie are shared securely with Smile ID for identity verification, as explained in our Privacy Policy.
        </Text>
      </ScrollView>
      <View className="gap-stack bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
        {problem ? (
          <Text accessibilityRole="alert" className="text-center text-[15px] text-destructive">
            {problem}
          </Text>
        ) : missing ? (
          <Text className="text-center text-[13px] text-muted-foreground">{missing}</Text>
        ) : null}
        <Button disabled={missing !== null || sending} className={missing !== null || sending ? "opacity-50" : ""} onPress={send}>
          {sending ? "Sending…" : "Submit for review"}
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

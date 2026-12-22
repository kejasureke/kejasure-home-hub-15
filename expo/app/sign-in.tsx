import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { formatPhone, reasonFor, startSession, toKenyanNumber } from "@/lib/account";
import { getMyProfile, requestLoginCode, verifyLoginCode } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

export default function SignInScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [typed, setTyped] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const sendCode = (number: string) => {
    setBusy(true);
    setProblem(null);
    requestLoginCode({ phone: number })
      .then((result) => {
        setPhone(number);
        setWait(result.cooldownSeconds);
      })
      .catch((error: unknown) => setProblem(reasonFor(error, "The code could not be sent. Try again.")))
      .finally(() => setBusy(false));
  };

  const submitPhone = () => {
    const number = toKenyanNumber(typed);
    if (!number) {
      setProblem("Enter a Kenyan mobile number, like 0712 345 678.");
      return;
    }
    sendCode(number);
  };

  const submitCode = () => {
    if (!phone) return;
    setBusy(true);
    setProblem(null);
    verifyLoginCode({ phone, code: code.trim() })
      .then(startSession)
      .then(() => getMyProfile().catch(() => null))
      .then((profile) => {
        if (profile && !profile.fullName?.trim()) router.replace("/name");
        else leave();
      })
      .catch((error: unknown) => setProblem(reasonFor(error, "That code did not work. Try again.")))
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
        {phone === null ? (
          <>
            <Text accessibilityRole="header" className="text-[28px] font-bold">
              What's your number?
            </Text>
            <Text className="text-[17px] text-muted-foreground">
              We'll text you a code to sign in. New here? The same step creates your account.
            </Text>
            <Input
              value={typed}
              onChangeText={setTyped}
              placeholder="0712 345 678"
              accessibilityLabel="Mobile number"
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={submitPhone}
              className="mt-stack min-h-[52px] text-[22px]"
            />
            {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
            <Button className="mt-stack" disabled={busy} onPress={submitPhone}>
              {busy ? "Sending…" : "Text me a code"}
            </Button>
            <Text className="pt-stack text-[13px] text-muted-foreground">
              Kenyan mobile numbers only. By continuing you accept KejaSure's Terms of use and Privacy policy, which you can
              read from the Profile tab.
            </Text>
          </>
        ) : (
          <>
            <Text accessibilityRole="header" className="text-[28px] font-bold">
              Enter the code
            </Text>
            <Text className="text-[17px] text-muted-foreground">Sent by SMS to {formatPhone(phone)}.</Text>
            <Input
              value={code}
              onChangeText={(next) => setCode(next.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit code"
              accessibilityLabel="Sign-in code"
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              autoFocus
              className="mt-stack min-h-[52px] text-[22px]"
            />
            {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
            <Button className="mt-stack" disabled={busy || code.length < 4} onPress={submitCode}>
              {busy ? "Checking…" : "Sign in"}
            </Button>
            <View className="flex-row justify-between pt-stack">
              <Button
                variant="ghost"
                onPress={() => {
                  setPhone(null);
                  setCode("");
                  setProblem(null);
                }}
              >
                Change number
              </Button>
              <Button variant="ghost" disabled={busy || wait > 0} onPress={() => sendCode(phone)}>
                {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
              </Button>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

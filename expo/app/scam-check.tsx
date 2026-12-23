import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { formatPhone, reasonFor, useSession } from "@/lib/account";
import { scamCheck } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { findListing, isLiveId } from "@/lib/listings";
import { listingRisk, notFound, phoneVerdict, readInput, reminders, type PhoneVerdict, type Risk } from "@/lib/scam-check";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

type Result =
  | { kind: "listing"; id: string; title: string; risk: Risk; reportsChecked: boolean }
  | { kind: "phone"; phone: string; verdict: PhoneVerdict }
  | { kind: "unknown" }
  | { kind: "sign-in" }
  | { kind: "failed"; message: string };

export default function ScamCheckScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const signedIn = session !== null;
  const [input, setInput] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [checking, setChecking] = useState(false);

  const check = async () => {
    const lookup = readInput(input.trim());
    if (!input.trim() || checking) return;
    tick();
    if (lookup.kind === "unknown") return setResult({ kind: "unknown" });
    if (lookup.kind === "phone" && !signedIn) return setResult({ kind: "sign-in" });
    setChecking(true);
    try {
      if (lookup.kind === "phone") {
        const found = await scamCheck({ phone: lookup.phone });
        setResult({ kind: "phone", phone: lookup.phone, verdict: phoneVerdict(found.reports, found.topReason, found.removed) });
        return;
      }
      const listing = findListing(lookup.id);
      // Reports exist only for published homes; an example home is judged on what it shows.
      const live = isLiveId(lookup.id) && signedIn;
      const found = live ? await scamCheck({ listingId: lookup.id }) : { reports: 0, removed: false };
      if (!listing && !found.removed && found.reports === 0) return setResult({ kind: "unknown" });
      setResult({
        kind: "listing",
        id: lookup.id,
        title: listing?.title ?? "Listing no longer shown",
        risk: listing ? listingRisk(listing, found.reports, found.removed) : listingRisk({ title: "", description: "", type: "", price: 0, bedrooms: 0, verified: true, amenities: ["", "", ""], images: ["", ""] }, found.reports, found.removed),
        reportsChecked: live,
      });
    } catch (error) {
      setResult({ kind: "failed", message: reasonFor(error, "The check could not be done. Check your connection and try again.") });
    } finally {
      setChecking(false);
    }
  };

  const bad = (result?.kind === "phone" && result.verdict.flagged) || (result?.kind === "listing" && result.risk.level === "high");
  const mid = result?.kind === "listing" && result.risk.level === "medium";
  const safe = (result?.kind === "phone" && !result.verdict.flagged) || (result?.kind === "listing" && result.risk.level === "low");
  const tone = bad ? colors.destructive : mid ? colors.gold : safe ? colors.primary : colors.mutedForeground;
  const glyph =
    bad || mid
      ? ({ sf: "exclamationmark.shield", android: "gpp_maybe" } as const)
      : safe
        ? ({ sf: "checkmark.shield", android: "verified_user" } as const)
        : ({ sf: "questionmark.circle", android: "help" } as const);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}>
        <Text className="text-[17px] font-semibold">Check before you pay anyone</Text>
        <Text className="text-[15px] text-muted-foreground">Paste a KejaSure listing link or a landlord's phone number.</Text>
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={check}
          placeholder="0712 345 678 or listing link"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Phone number or listing link"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          className="min-h-[52px] rounded-control bg-muted px-inset text-[17px] text-foreground"
        />
        <Button disabled={!input.trim() || checking} className={!input.trim() || checking ? "opacity-50" : ""} onPress={check}>
          {checking ? "Checking…" : "Check now"}
        </Button>

        {result ? (
          <View
            accessibilityLiveRegion="polite"
            className="flex-row gap-item bg-card p-inset"
            style={{ borderRadius: radius.card, borderWidth: bad || mid ? 1 : hairline, borderColor: bad || mid ? tone : colors.border }}
          >
            <SymbolView {...symbolProps(glyph.sf, { android: glyph.android })} tintColor={tone} size={26} />
            <View className="flex-1 gap-inline">
              {result.kind === "unknown" ? (
                <>
                  <Text className="text-[17px] font-semibold">{notFound.title}</Text>
                  <Text className="text-[15px] text-muted-foreground">{notFound.detail}</Text>
                </>
              ) : result.kind === "sign-in" ? (
                <>
                  <Text className="text-[17px] font-semibold">Sign in to check a number</Text>
                  <Text className="text-[15px] text-muted-foreground">Reports come from KejaSure members, so checking a number needs an account.</Text>
                  <Button variant="tinted" className="mt-stack" onPress={() => router.push("/sign-in")}>
                    Sign in
                  </Button>
                </>
              ) : result.kind === "failed" ? (
                <>
                  <Text className="text-[17px] font-semibold">Couldn't check</Text>
                  <Text className="text-[15px] text-muted-foreground">{result.message}</Text>
                  <Button variant="tinted" className="mt-stack" onPress={check}>
                    Try again
                  </Button>
                </>
              ) : result.kind === "phone" ? (
                <>
                  <Text className="text-[17px] font-semibold">{result.verdict.title}</Text>
                  <Text className="text-[13px] text-muted-foreground">{formatPhone(result.phone)}</Text>
                  <Text className="text-[15px] text-muted-foreground">{result.verdict.detail}</Text>
                </>
              ) : (
                <>
                  <Text className="text-[17px] font-semibold">{result.risk.label}</Text>
                  <Text numberOfLines={2} className="text-[13px] text-muted-foreground">
                    {result.title}
                  </Text>
                  {result.risk.flags.map((flag) => (
                    <Text key={flag} className="text-[15px]">
                      • {flag}
                    </Text>
                  ))}
                  {result.risk.flags.length === 0 ? <Text className="text-[15px] text-muted-foreground">Nothing worrying found. Still, only pay after a real viewing.</Text> : null}
                  {!result.reportsChecked && isLiveId(result.id) ? <Text className="text-[13px] text-muted-foreground">Sign in to also see reports from other people.</Text> : null}
                  {findListing(result.id) ? (
                    <Button variant="tinted" className="mt-stack" onPress={() => router.push({ pathname: "/listing/[id]", params: { id: result.id } })}>
                      Open listing
                    </Button>
                  ) : null}
                </>
              )}
            </View>
          </View>
        ) : null}

        <View className="gap-inline bg-muted p-inset" style={{ borderRadius: radius.card }}>
          <Text className="text-[15px] font-semibold">Kumbuka</Text>
          {reminders.map((line) => (
            <Text key={line} className="text-[15px] text-muted-foreground">
              • {line}
            </Text>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

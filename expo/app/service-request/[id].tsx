import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/Chip";
import { DateField, EmptyState } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { reasonFor, useSession } from "@/lib/account";
import { createBooking } from "@/lib/api.gen";
import { dayKey } from "@/lib/bookings";
import { success } from "@/lib/haptics";
import { isLiveId } from "@/lib/listings";
import { readable } from "@/lib/layout";
import { serviceRequestCopy, slotIsPast, timeSlots, unlockLine } from "@/lib/request-copy";
import { useServices } from "@/lib/services";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const areas = ["Kilimani", "Westlands", "Lavington", "South B", "South C", "Langata", "Karen", "Kileleshwa", "Parklands", "Embakasi", "Ruaka", "Ngong Rd"];

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-item">
      <Text className="text-[15px] text-muted-foreground">{label}</Text>
      <Text className="flex-1 text-right text-[15px] font-medium">{value}</Text>
    </View>
  );
}

export default function ServiceRequestScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const providers = useServices();
  const provider = providers.find((s) => s.id === id);
  const [day, setDay] = useState(() => new Date());
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [step, setStep] = useState<"details" | "confirm">("details");
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (!provider) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        <EmptyState title="This provider is no longer listed" action={{ label: "Back to services", onPress: () => router.back() }} />
      </View>
    );
  }

  const copy = serviceRequestCopy(provider);
  const title = <Stack.Screen options={{ title: copy.cta }} />;

  if (session === null) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        {title}
        <EmptyState
          title="Sign in free to send your request"
          description={unlockLine(copy)}
          action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
        />
      </View>
    );
  }

  if (sent) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        {title}
        <EmptyState
          title="Request sent"
          description={`${provider.name} has 2 hours to answer. You'll see the reply in My Bookings and your notifications.`}
          action={{ label: "See My Bookings", onPress: () => router.replace("/my-bookings") }}
        />
      </View>
    );
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const dayIsPast = day.getTime() < startOfToday.getTime();
  const ready = !dayIsPast && time !== "" && !slotIsPast(day, time) && location.trim() !== "";
  const dayLabel = day.toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {title}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group, gap: space.inset }}
      >
        {step === "details" ? (
          <>
            <View className="flex-row items-center gap-item rounded-control bg-muted p-item">
              <Text className="text-[26px] leading-[34px]">{provider.avatar}</Text>
              <View className="flex-1">
                <Text className="text-[17px] font-semibold">{provider.name}</Text>
                <Text className="text-[13px] text-muted-foreground">
                  {provider.category}
                  {provider.price ? ` · ${provider.price}` : ""}
                </Text>
              </View>
              {provider.reviews > 0 ? <Text className="text-[13px] font-medium text-primary">⭐ {provider.rating}</Text> : null}
            </View>

            {provider.busyNow ? (
              <View className="gap-inline rounded-control bg-muted p-item">
                <Text className="text-[15px] font-semibold">🟠 Busy right now</Text>
                <Text className="text-[13px] text-muted-foreground">Pick a later time, or go back and choose a provider who is free now.</Text>
              </View>
            ) : null}

            <View className="gap-stack">
              <Text accessibilityRole="header" className="text-[17px] font-semibold">
                Select Date
              </Text>
              <DateField label="Date" value={day} onChange={setDay} />
              {dayIsPast ? <Text className="text-[13px] text-destructive">Pick today or a later date.</Text> : null}
            </View>

            <View className="gap-stack">
              <Text accessibilityRole="header" className="text-[17px] font-semibold">
                Select Time
              </Text>
              <View className="flex-row flex-wrap gap-stack">
                {timeSlots.map((slot) => {
                  const past = dayIsPast || slotIsPast(day, slot);
                  const selected = time === slot && !past;
                  return (
                    <Pressable
                      key={slot}
                      accessibilityRole="button"
                      accessibilityLabel={slot}
                      accessibilityState={{ selected, disabled: past }}
                      disabled={past}
                      onPress={() => setTime(slot)}
                      className={cn("min-h-[44px] items-center justify-center rounded-control active:opacity-70", selected ? "bg-primary" : "bg-muted", past ? "opacity-40" : "")}
                      style={{ width: "31%" }}
                    >
                      <Text className={cn("text-[15px] font-medium", selected ? "text-primary-foreground" : "text-foreground")}>{slot}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {(provider.jobCapacity ?? 1) > 1 ? (
                <Text className="text-[13px] text-muted-foreground">This provider can take {provider.jobCapacity} jobs at the same time.</Text>
              ) : null}
            </View>

            <View className="gap-stack">
              <Text accessibilityRole="header" className="text-[17px] font-semibold">
                Service Location
              </Text>
              <View className="flex-row flex-wrap gap-x-stack">
                {areas.map((area) => (
                  <Chip key={area} label={area} selected={location === area} onPress={() => setLocation(area)} />
                ))}
              </View>
              <Input
                value={location}
                onChangeText={setLocation}
                placeholder="Or type a specific address..."
                accessibilityLabel="Service location"
                maxLength={200}
                textContentType="fullStreetAddress"
              />
              <Text className="text-[13px] text-muted-foreground">Tap an area or type your full address</Text>
            </View>

            <View className="flex-row gap-stack">
              <SymbolView {...symbolProps("lock")} tintColor={colors.mutedForeground} size={16} />
              <Text className="flex-1 text-[13px] text-muted-foreground">{unlockLine(copy)}</Text>
            </View>
            <Button
              disabled={!ready}
              accessibilityState={{ disabled: !ready }}
              className={ready ? "" : "bg-muted"}
              onPress={() => {
                setProblem(null);
                setStep("confirm");
              }}
            >
              Continue
            </Button>
          </>
        ) : (
          <>
            <View className="gap-stack rounded-control bg-card p-inset" style={{ borderWidth: hairline, borderColor: colors.border }}>
              <Text accessibilityRole="header" className="pb-inline text-[17px] font-semibold text-primary">
                Request summary
              </Text>
              <SummaryRow label="Provider" value={provider.name} />
              <SummaryRow label="Service" value={provider.category} />
              <SummaryRow label="Date" value={dayLabel} />
              <SummaryRow label="Time" value={time} />
              <SummaryRow label="Location" value={location.trim()} />
              {provider.price ? <SummaryRow label="Estimated Cost" value={provider.price} /> : null}
            </View>
            <View className="rounded-control bg-muted p-item">
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                <Text className="text-[13px] font-semibold">How it works: </Text>
                Free for tenants. {unlockLine(copy)}
              </Text>
            </View>
            {problem ? <Text className="text-center text-[15px] text-destructive">{problem}</Text> : null}
            <Button
              disabled={sending}
              className={sending ? "opacity-50" : ""}
              onPress={() => {
                // The website's example providers cannot receive requests; only providers who published from an account can.
                if (!isLiveId(provider.id)) {
                  setProblem("This is a sample provider. Requests open on live providers who joined KejaSure.");
                  return;
                }
                setSending(true);
                setProblem(null);
                createBooking({ listingId: provider.id, type: "service", checkIn: dayKey(day), time, place: location.trim() })
                  .then(() => {
                    success();
                    setSent(true);
                  })
                  .catch((error: unknown) => setProblem(reasonFor(error, "Your request could not be sent. Try again.")))
                  .finally(() => setSending(false));
              }}
            >
              {sending ? "Sending…" : "Send request"}
            </Button>
            <Button variant="tinted" onPress={() => setStep("details")}>
              Go Back
            </Button>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

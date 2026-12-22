import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { reasonFor, useSession } from "@/lib/account";
import { createBooking, listMyBookings } from "@/lib/api.gen";
import {
  canRequestViewing,
  dayStrip,
  homeRequestCopy,
  MAX_PENDING_VIEWINGS,
  nightsBetween,
  pendingViewingCount,
  shortDay,
  stayEstimate,
  unlockLine,
  viewingTimes,
  type BookingLike,
} from "@/lib/bookings";
import { readable } from "@/lib/layout";
import { formatKes, isLiveId, placeLabel, refreshLiveHomes, useListing } from "@/lib/listings";
import { slotIsPast } from "@/lib/request-copy";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-item">
      <Text className="text-[15px] text-muted-foreground">{label}</Text>
      <Text className="flex-1 text-right text-[15px] font-medium">{value}</Text>
    </View>
  );
}

function DayStrip({
  title,
  days,
  value,
  onChange,
}: {
  title: string;
  days: { value: string; label: string; date: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View className="gap-stack">
      <Text accessibilityRole="header" className="text-[17px] font-semibold">
        {title}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.stack }}>
        {days.map((d) => {
          const selected = d.value === value;
          return (
            <Pressable
              key={d.value}
              accessibilityRole="button"
              accessibilityLabel={`${title} ${d.label}, ${d.date}`}
              accessibilityState={{ selected }}
              onPress={() => onChange(d.value)}
              className={cn("min-h-[56px] min-w-[76px] items-center justify-center rounded-control px-item active:opacity-70", selected ? "bg-primary" : "bg-muted")}
            >
              <Text className={cn("text-[13px]", selected ? "text-primary-foreground" : "text-muted-foreground")}>{d.label}</Text>
              <Text className={cn("text-[15px] font-semibold", selected ? "text-primary-foreground" : "text-foreground")}>{d.date}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function RequestScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, loading } = useSession();
  const listing = useListing(id);
  const signedIn = session !== null;
  const [mine, setMine] = useState<BookingLike[]>([]);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(1);
  const [step, setStep] = useState<"select" | "confirm" | "sent">("select");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    // Only for the "n/3 pending" line; the server refuses a fourth pending viewing whatever this shows.
    listMyBookings()
      .then(({ bookings }) => setMine(bookings))
      .catch(() => undefined);
  }, [signedIn]);

  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const centered = { flex: 1, backgroundColor: colors.background, justifyContent: "center" } as const;

  if (!listing) {
    return (
      <View style={centered}>
        <EmptyState title="This home is no longer listed" description="It may have been taken or removed." action={{ label: "Back", onPress: back }} />
      </View>
    );
  }

  const copy = homeRequestCopy(listing);
  const title = <Stack.Screen options={{ title: copy.title }} />;
  const stay = listing.type === "shortstay";

  if (!isLiveId(listing.id)) {
    return (
      <View style={centered}>
        {title}
        <EmptyState
          title="Sample listing"
          description="This is an example home. Requests open on live homes posted by landlords."
          action={{ label: "Back to listing", onPress: back }}
        />
      </View>
    );
  }
  if (!listing.available) {
    return (
      <View style={centered}>
        {title}
        <EmptyState
          title="This home was taken"
          description="The landlord found a tenant. Requests are closed."
          action={{ label: "Back to listing", onPress: back }}
        />
      </View>
    );
  }
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: space.margin, gap: space.item }} accessibilityLabel="Loading">
        {title}
        <View className="h-[64px] rounded-control bg-muted" />
        <View className="h-[56px] rounded-control bg-muted" />
        <View className="h-[120px] rounded-control bg-muted" />
      </View>
    );
  }
  if (!signedIn) {
    return (
      <View style={centered}>
        {title}
        <EmptyState title="Sign in free to send your request" description={unlockLine(copy)} action={{ label: "Sign in", onPress: () => router.push("/sign-in") }} />
      </View>
    );
  }
  if (!stay && step !== "sent" && !canRequestViewing(mine)) {
    return (
      <View style={centered}>
        {title}
        <EmptyState
          title="3 viewings already pending"
          description="Wait for a reply or cancel a pending viewing in My Bookings before requesting another."
          action={{ label: "Open My Bookings", onPress: () => router.replace("/my-bookings") }}
        />
      </View>
    );
  }

  const days = dayStrip(stay ? 14 : 7);
  const outDays = dayStrip(15).filter((d) => checkIn !== "" && d.value > checkIn);
  const nights = stay && checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const estimate = stay && nights > 0 ? stayEstimate(listing.price, checkIn, checkOut) : 0;
  const pickedDay = checkIn ? new Date(`${checkIn}T00:00:00`) : null;
  const timePast = (slot: string) => pickedDay !== null && slotIsPast(pickedDay, slot);
  const ready = stay ? nights > 0 && guests > 0 : checkIn !== "" && time !== "" && !timePast(time);

  const send = () => {
    setBusy(true);
    setProblem(null);
    createBooking(stay ? { listingId: listing.id, type: "short_stay", checkIn, checkOut, guests } : { listingId: listing.id, type: "viewing", checkIn, time })
      .then(() => setStep("sent"))
      .catch((error: unknown) => {
        setProblem(reasonFor(error, "Your request could not be sent. Try again."));
        // The home may have just been taken or its dates booked: read it again.
        void refreshLiveHomes();
      })
      .finally(() => setBusy(false));
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group, gap: space.inset }}
    >
      {title}
      {step === "sent" ? (
        <View className="items-center gap-item pt-group">
          <SymbolView {...symbolProps("checkmark.circle.fill")} tintColor={colors.primary} size={48} />
          <Text accessibilityRole="header" className="text-center text-[22px] font-bold">
            Request sent
          </Text>
          <Text className="text-center text-[15px] text-muted-foreground">
            {unlockLine(copy)} It closes on its own if there is no reply in 24 hours.
          </Text>
          <Button className="mt-stack self-stretch" onPress={() => router.replace("/my-bookings")}>
            View in My Bookings
          </Button>
          <Button variant="tinted" className="self-stretch" onPress={back}>
            Done
          </Button>
        </View>
      ) : step === "select" ? (
        <>
          <View className="gap-inline rounded-control bg-muted p-item">
            <Text className="text-[17px] font-semibold">{listing.title}</Text>
            <Text className="text-[13px] text-muted-foreground">
              {placeLabel(listing)} · {formatKes(listing.price)}
              {listing.priceUnit}
            </Text>
          </View>
          {stay ? null : (
            <Text className="text-[13px] text-muted-foreground">
              Pending viewings: {pendingViewingCount(mine)}/{MAX_PENDING_VIEWINGS}
            </Text>
          )}
          <DayStrip
            title={stay ? "Check-in" : "Select Date"}
            days={days}
            value={checkIn}
            onChange={(value) => {
              setCheckIn(value);
              if (checkOut && checkOut <= value) setCheckOut("");
            }}
          />
          {stay ? (
            <>
              {checkIn ? <DayStrip title="Check-out" days={outDays} value={checkOut} onChange={setCheckOut} /> : null}
              <Stepper label="Guests" value={guests} min={1} max={12} onChange={setGuests} format={(n) => (n === 1 ? "1 guest" : `${n} guests`)} />
              {nights > 0 ? (
                <View className="gap-stack rounded-control bg-card p-inset" style={{ borderWidth: hairline, borderColor: colors.border }}>
                  <Text className="text-[15px] font-semibold">Estimated cost</Text>
                  <SummaryRow label={`${formatKes(listing.price)} × ${nights} ${nights === 1 ? "night" : "nights"}`} value={formatKes(estimate)} />
                  <Text className="text-[13px] text-muted-foreground">An estimate only. You pay the host directly; KejaSure never collects it.</Text>
                </View>
              ) : null}
            </>
          ) : (
            <View className="gap-stack">
              <Text accessibilityRole="header" className="text-[17px] font-semibold">
                Select Time
              </Text>
              <View className="flex-row flex-wrap gap-stack">
                {viewingTimes.map((slot) => {
                  const past = timePast(slot);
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
            </View>
          )}
          <View className="flex-row gap-stack">
            <SymbolView {...symbolProps("lock", { android: "lock" })} tintColor={colors.mutedForeground} size={16} />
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
            <SummaryRow label={stay ? "Stay" : "Home"} value={listing.title} />
            <SummaryRow label="Location" value={placeLabel(listing)} />
            {stay ? (
              <>
                <SummaryRow label="Check-in" value={shortDay(checkIn)} />
                <SummaryRow label="Check-out" value={shortDay(checkOut)} />
                <SummaryRow label="Guests" value={String(guests)} />
                <SummaryRow label="Estimated cost" value={`${formatKes(estimate)} for ${nights} ${nights === 1 ? "night" : "nights"}`} />
              </>
            ) : (
              <>
                <SummaryRow label="Date" value={shortDay(checkIn)} />
                <SummaryRow label="Time" value={time} />
              </>
            )}
          </View>
          <View className="rounded-control bg-muted p-item">
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              <Text className="text-[13px] font-semibold">How it works: </Text>
              Free for tenants. {unlockLine(copy)} KejaSure does not collect rent or deposits. Never pay before you have viewed the home.
            </Text>
          </View>
          {problem ? <Text className="text-center text-[15px] text-destructive">{problem}</Text> : null}
          <Button disabled={busy} onPress={send}>
            {busy ? "Sending…" : "Send request"}
          </Button>
          <Button variant="tinted" disabled={busy} onPress={() => setStep("select")}>
            Go Back
          </Button>
        </>
      )}
    </ScrollView>
  );
}

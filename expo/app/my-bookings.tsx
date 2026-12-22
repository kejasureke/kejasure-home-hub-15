import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor, useSession } from "@/lib/account";
import { cancelBooking, listMyBookings, type ListMyBookingsOutput } from "@/lib/api.gen";
import {
  bookingKind,
  bookingState,
  bookingTabs,
  closeReasonLabel,
  emptyTitle,
  inTab,
  kindLabel,
  nightsBetween,
  shortDay,
  stateLabel,
  type BookingState,
  type BookingTab,
} from "@/lib/bookings";
import { readable } from "@/lib/layout";
import { formatKes, photoSource } from "@/lib/listings";
import { readNotes } from "@/lib/phone-notes";
import { noteSummary, type ViewingNote } from "@/lib/viewing-notes";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Booking = ListMyBookingsOutput["bookings"][number];

const pillTone: Record<BookingState, string> = {
  pending: "bg-muted text-foreground",
  accepted: "bg-primary/15 text-primary",
  declined: "bg-destructive/15 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  completed: "bg-muted text-muted-foreground",
  other: "bg-muted text-muted-foreground",
};

function whenLine(b: Booking): string {
  if (bookingKind(b.type) === "stay" && b.checkIn && b.checkOut) {
    const nights = nightsBetween(b.checkIn, b.checkOut);
    const guests = b.guests ? ` · ${b.guests} ${b.guests === 1 ? "guest" : "guests"}` : "";
    return `${shortDay(b.checkIn)} – ${shortDay(b.checkOut)} · ${nights} ${nights === 1 ? "night" : "nights"}${guests}`;
  }
  return [shortDay(b.checkIn), b.time].filter(Boolean).join(" · ");
}

export default function MyBookingsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = session !== null;
  const [tab, setTab] = useState<BookingTab>("pending");
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, ViewingNote>>({});

  const load = useCallback(
    () =>
      listMyBookings()
        .then((result) => {
          setBookings(result.bookings);
          setFailed(false);
        })
        .catch(() => setFailed(true)),
    [],
  );

  useFocusEffect(
    useCallback(() => {
      void readNotes().then(setNotes);
      if (signedIn) void load();
      else setBookings(null);
    }, [signedIn, load]),
  );

  const openNote = (b: Booking) =>
    router.push({
      pathname: "/viewing-note/[id]",
      params: {
        id: b.id,
        title: b.listingTitle ?? "Viewing",
        place: [b.estate, b.county].filter(Boolean).join(", "),
        date: shortDay(b.checkIn),
      },
    });

  if (!sessionLoading && !signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        <EmptyState
          title="Sign in to see your bookings"
          description="Your viewing and stay requests are kept with your account."
          action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
        />
      </View>
    );
  }

  const cancel = (b: Booking) => {
    setCancelling(b.id);
    cancelBooking({ id: b.id })
      .then((done) => {
        setBookings((list) => (list ?? []).map((row) => (row.id === done.id ? { ...row, status: done.status } : row)));
        toast.show({ message: "Booking cancelled" });
      })
      .catch((error: unknown) => {
        toast.show({ message: reasonFor(error, "This request could not be cancelled. Try again.") });
        void load();
      })
      .finally(() => {
        setCancelling(null);
        setAsking(null);
      });
  };

  const shown = (bookings ?? []).filter((b) => inTab(b.status, tab));
  const header = (
    <View className="gap-item pb-stack">
      <Text className="text-[15px] text-muted-foreground">Track viewings and stays</Text>
      <SegmentedControl options={bookingTabs.map((t) => ({ label: t.label, value: t.value }))} value={tab} onChange={setTab} />
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={shown}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.primary}
          onRefresh={() => {
            setRefreshing(true);
            void load().finally(() => setRefreshing(false));
          }}
        />
      }
      ListHeaderComponent={header}
      ListEmptyComponent={
        bookings === null && !failed ? (
          <View className="gap-item" accessibilityLabel="Loading">
            {[0, 1, 2].map((i) => (
              <View key={i} className="h-[112px] bg-muted" style={{ borderRadius: radius.card }} />
            ))}
          </View>
        ) : failed && bookings === null ? (
          <View className="gap-stack pt-group">
            <Text className="text-center text-[17px]">Your bookings could not be loaded.</Text>
            <Button variant="tinted" onPress={() => void load()}>
              Retry
            </Button>
          </View>
        ) : (
          <View className="gap-stack pt-group">
            <Text className="text-center text-[17px] font-semibold">{emptyTitle[tab]}</Text>
            <Text className="text-center text-[15px] text-muted-foreground">
              Browse listings and tap "Request Viewing" or "Book Stay" to send a request.
            </Text>
            <Button className="mt-stack" onPress={() => router.dismissTo("/")}>
              Browse Rentals
            </Button>
          </View>
        )
      }
      renderItem={({ item }) => {
        const state = bookingState(item.status);
        const kind = bookingKind(item.type);
        const closed = closeReasonLabel(item.closeReason);
        const open = state === "pending" || state === "accepted";
        return (
          <View className="gap-item bg-card p-inset" style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.listingTitle ?? "Listing"}, ${stateLabel[state]}`}
              onPress={() => router.push({ pathname: "/listing/[id]", params: { id: item.listingId } })}
              className="flex-row gap-item active:opacity-80"
            >
              <Image
                source={photoSource(item.image ?? undefined)}
                contentFit="cover"
                style={{ width: 64, height: 64, borderRadius: radius.control, backgroundColor: colors.muted }}
              />
              <View className="flex-1 gap-inline">
                <View className="flex-row items-start gap-stack">
                  <Text numberOfLines={2} className="flex-1 text-[15px] font-semibold">
                    {item.listingTitle ?? "Listing no longer available"}
                  </Text>
                  <View className={cn("rounded-full px-stack py-[2px]", pillTone[state].split(" ")[0])}>
                    <Text className={cn("text-[13px] font-semibold", pillTone[state].split(" ")[1])}>{stateLabel[state]}</Text>
                  </View>
                </View>
                {item.estate || item.county ? (
                  <Text className="text-[13px] text-muted-foreground">{[item.estate, item.county].filter(Boolean).join(", ")}</Text>
                ) : null}
                <Text className="text-[13px] text-muted-foreground">
                  {kindLabel[kind]}
                  {whenLine(item) ? ` · ${whenLine(item)}` : ""}
                </Text>
                {item.place ? <Text className="text-[13px] text-muted-foreground">{item.place}</Text> : null}
                {kind === "stay" && item.totalKes ? (
                  <Text className="text-[13px] text-muted-foreground">Estimated cost {formatKes(item.totalKes)}</Text>
                ) : null}
              </View>
            </Pressable>

            {closed ? <Text className="text-[13px] font-semibold text-muted-foreground">{closed}</Text> : null}
            {state === "pending" ? (
              <Text className="text-[13px] text-muted-foreground">Closes on its own if there is no reply in {kind === "service" ? "2 hours" : "24 hours"}.</Text>
            ) : null}
            {state === "accepted" && kind === "stay" ? (
              <Text className="text-[13px] text-muted-foreground">
                <Text className="text-[13px] font-semibold">Safety: </Text>
                Arrange payment directly with the host on arrival. KejaSure does not handle rent or deposits.
              </Text>
            ) : null}

            {asking === item.id ? (
              <View className="gap-stack">
                <Text className="text-[15px]">Cancel this request? It cannot be brought back.</Text>
                <View className="flex-row gap-stack">
                  <Button variant="tinted" className="flex-1" disabled={cancelling === item.id} onPress={() => setAsking(null)}>
                    Keep it
                  </Button>
                  <Pressable
                    accessibilityRole="button"
                    disabled={cancelling === item.id}
                    onPress={() => cancel(item)}
                    className="min-h-[48px] flex-1 items-center justify-center rounded-control bg-destructive px-4 active:opacity-80 disabled:opacity-50"
                  >
                    <Text className="text-[15px] font-semibold text-destructive-foreground">{cancelling === item.id ? "Cancelling…" : "Yes, cancel"}</Text>
                  </Pressable>
                </View>
              </View>
            ) : open ? (
              <View className="gap-stack">
                <View className="flex-row gap-stack">
                  {state === "accepted" ? (
                    <Button className="flex-1" onPress={() => router.navigate("/chats")}>
                      Chat
                    </Button>
                  ) : (
                    <Button
                      className="flex-1"
                      accessibilityLabel={`Reschedule ${item.listingTitle ?? "request"}`}
                      onPress={() =>
                        router.push({
                          pathname: "/reschedule/[id]",
                          params: {
                            id: item.id,
                            type: item.type,
                            ...(item.checkIn ? { checkIn: item.checkIn } : {}),
                            ...(item.checkOut ? { checkOut: item.checkOut } : {}),
                            ...(item.time ? { time: item.time } : {}),
                            ...(item.listingTitle ? { title: item.listingTitle } : {}),
                          },
                        })
                      }
                    >
                      Reschedule
                    </Button>
                  )}
                  <Button variant="tinted" className="flex-1" onPress={() => setAsking(item.id)}>
                    Cancel booking
                  </Button>
                </View>
                {state === "accepted" && kind === "viewing" ? (
                  <View className="flex-row gap-stack">
                    <Button variant="tinted" className="flex-1" onPress={() => openNote(item)}>
                      {notes[item.id] ? "My viewing notes" : "Add viewing notes"}
                    </Button>
                    <Button
                      variant="tinted"
                      className="flex-1"
                      onPress={() => router.push({ pathname: "/move-in/[id]", params: { id: item.listingId, ...(item.listingTitle ? { title: item.listingTitle } : {}) } })}
                    >
                      Move-in checklist
                    </Button>
                  </View>
                ) : null}
              </View>
            ) : state === "completed" ? (
              <View className="flex-row gap-stack">
                {kind === "service" ? null : (
                  <Button
                    className="flex-1"
                    accessibilityLabel={`Review ${item.listingTitle ?? "this place"}`}
                    onPress={() => router.push({ pathname: "/review/[id]", params: { id: item.listingId, ...(item.listingTitle ? { title: item.listingTitle } : {}) } })}
                  >
                    {kind === "stay" ? "Review your stay" : "Write a review"}
                  </Button>
                )}
                {kind === "viewing" ? (
                  <Button variant="tinted" className="flex-1" onPress={() => openNote(item)}>
                    {notes[item.id] ? "My viewing notes" : "Add viewing notes"}
                  </Button>
                ) : null}
              </View>
            ) : null}
            {notes[item.id] && noteSummary(notes[item.id] ?? { checks: {} }) ? (
              <Text className="text-[13px] text-muted-foreground">Your notes: {noteSummary(notes[item.id] ?? { checks: {} })}</Text>
            ) : null}
          </View>
        );
      }}
    />
  );
}

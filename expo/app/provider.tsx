import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, HeaderActions, SegmentedControl, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor, useSession } from "@/lib/account";
import {
  answerRequest,
  listIncomingRequests,
  listMyListings,
  updateMyListing,
  type ListIncomingRequestsOutput,
  type ListMyListingsOutput,
} from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { formatKes, refreshLiveHomes } from "@/lib/listings";
import {
  acceptedAction,
  answeredToast,
  closedLabel,
  confirmLine,
  isOpenRequest,
  isProvider,
  listingStateLine,
  replyWithin,
  requestWhen,
  segmentName,
  segmentsFor,
  sixPmOrNextHour,
} from "@/lib/provider";
import { useMode } from "@/lib/role";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

type Request = ListIncomingRequestsOutput["requests"][number];
type Listing = ListMyListingsOutput["listings"][number];
type Tab = "requests" | "listings";
type Item = { kind: "request"; request: Request } | { kind: "closed"; request: Request } | { kind: "listing"; listing: Listing };

function Card({ children }: { children: React.ReactNode }) {
  const colors = useThemeColors();
  return (
    <View className="gap-item bg-card p-inset" style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}>
      {children}
    </View>
  );
}

export default function ProviderScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const mode = useMode();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = session !== null;
  const [tab, setTab] = useState<Tab>("requests");
  const [requests, setRequests] = useState<Request[] | null>(null);
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [showClosed, setShowClosed] = useState(false);

  const load = useCallback(
    () =>
      Promise.all([listIncomingRequests(), listMyListings()])
        .then(([r, l]) => {
          setRequests(r.requests);
          setListings(l.listings);
          setFailed(false);
        })
        .catch(() => setFailed(true)),
    [],
  );

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      void load();
      // New requests arrive while the screen is open; replies are timed.
      const timer = setInterval(() => void load(), 30_000);
      return () => clearInterval(timer);
    }, [signedIn, load]),
  );

  if (!sessionLoading && !signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <EmptyState title="Sign in to manage your listings" description="Your requests and listings are kept with your account." action={{ label: "Sign in", onPress: () => router.push("/sign-in") }} />
      </View>
    );
  }
  if (!isProvider(mode)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <EmptyState title="Switch mode to list a property" description="Choose Landlord, Agency, Host or Service under Active Mode on your profile." action={{ label: "Back to profile", onPress: () => router.back() }} />
      </View>
    );
  }

  const answer = (r: Request, status: "accepted" | "declined" | "completed") => {
    setBusy(r.id);
    answerRequest({ id: r.id, status })
      .then(() => {
        if (status === "accepted") success();
        toast.show({ message: answeredToast(status) });
      })
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "That request could not be updated. Try again.") }))
      .finally(() => {
        setBusy(null);
        void load();
      });
  };

  const change = (id: string, patch: Omit<Parameters<typeof updateMyListing>[0], "id">, done: string) => {
    setBusy(id);
    updateMyListing({ id, ...patch })
      .then(() => {
        toast.show({ message: done });
        void refreshLiveHomes();
      })
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "That listing could not be updated. Try again.") }))
      .finally(() => {
        setBusy(null);
        void load();
      });
  };

  const open = (requests ?? []).filter((r) => isOpenRequest(r.status));
  const closed = (requests ?? []).filter((r) => !isOpenRequest(r.status));
  const waiting = open.filter((r) => r.status === "requested").length;
  const services = (listings ?? []).filter((l) => l.segment === "service" && l.status === "active");
  const busyUntil = services
    .map((l) => l.busyUntil)
    .filter((b): b is string => !!b && new Date(b).getTime() > Date.now())
    .sort()
    .pop();
  const capacity = services[0]?.jobCapacity ?? 1;
  const setServicesBusy = (until: Date | null) => {
    for (const service of services) {
      change(service.id, { busyUntil: until ? until.toISOString() : null }, until ? "You're shown as busy. Clients see free providers first." : "You're shown as available");
    }
  };

  const data: Item[] =
    tab === "requests"
      ? [
          ...open.map((request): Item => ({ kind: "request", request })),
          ...(showClosed ? closed.map((request): Item => ({ kind: "closed", request })) : []),
        ]
      : (listings ?? []).map((listing): Item => ({ kind: "listing", listing }));
  const loading = requests === null && !failed;
  const canAdd = segmentsFor(mode).length > 0;

  const header = (
    <View className="gap-item pb-stack">
      <SegmentedControl
        options={[
          { label: waiting > 0 ? `Requests (${waiting})` : "Requests", value: "requests" as Tab },
          { label: "My listings", value: "listings" as Tab },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "requests" ? (
        <Text className="text-[13px] text-muted-foreground">
          Reply fast — services close after 2 hours, homes and stays after 24 hours. Phone numbers are shared only after you accept.
        </Text>
      ) : services.length > 0 ? (
        <Card>
          <View className="flex-row items-center gap-stack">
            <Text className="flex-1 text-[15px] font-semibold">Your availability</Text>
            <Text className={busyUntil ? "text-[13px] font-semibold" : "text-[13px] font-semibold text-primary"}>
              {busyUntil ? `Busy until ${new Date(busyUntil).toLocaleTimeString("en-KE", { hour: "numeric", minute: "2-digit" })}` : "Available now"}
            </Text>
          </View>
          <Text className="text-[13px] text-muted-foreground">When you're busy, clients see free providers first.</Text>
          <View className="flex-row flex-wrap gap-stack">
            {[1, 2, 4].map((hours) => (
              <Button key={hours} variant="tinted" onPress={() => setServicesBusy(new Date(Date.now() + hours * 3_600_000))}>
                {`Busy ${hours} hr${hours > 1 ? "s" : ""}`}
              </Button>
            ))}
            <Button variant="tinted" onPress={() => setServicesBusy(sixPmOrNextHour())}>
              Till 6 PM
            </Button>
          </View>
          {busyUntil ? <Button onPress={() => setServicesBusy(null)}>I'm free now</Button> : null}
          <Stepper
            label="Jobs at the same time"
            detail="Have a team? Clients can book you for this many jobs at one time slot."
            value={capacity}
            min={1}
            max={10}
            onChange={(value) => {
              for (const service of services) change(service.id, { jobCapacity: value }, "Saved");
            }}
          />
        </Card>
      ) : (
        <Text className="text-[13px] text-muted-foreground">
          Mark a home taken once a tenant agrees. Tap "Still available" at least every 7 days, or tenants see "Not confirmed recently".
        </Text>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {canAdd ? <HeaderActions actions={[{ label: "Add listing", icon: "plus", onPress: () => router.push("/listing-form") }]} /> : null}
      <FlatList
        data={data}
        keyExtractor={(item) => (item.kind === "listing" ? `l-${item.listing.id}` : `r-${item.request.id}`)}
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
          loading ? (
            <View className="gap-item" accessibilityLabel="Loading">
              {[0, 1, 2].map((i) => (
                <View key={i} className="h-[112px] bg-muted" style={{ borderRadius: radius.card }} />
              ))}
            </View>
          ) : failed && requests === null ? (
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px]">Your dashboard could not be loaded.</Text>
              <Button variant="tinted" onPress={() => void load()}>
                Retry
              </Button>
            </View>
          ) : tab === "requests" ? (
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px] font-semibold">No requests right now</Text>
              <Text className="text-center text-[15px] text-muted-foreground">New viewing, stay and service requests show here.</Text>
            </View>
          ) : (
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px] font-semibold">No listings yet</Text>
              <Text className="text-center text-[15px] text-muted-foreground">Add your first listing so tenants can find it and send you requests.</Text>
              <Button className="mt-stack" onPress={() => router.push("/listing-form")}>
                Add listing
              </Button>
            </View>
          )
        }
        ListFooterComponent={
          tab === "requests" && closed.length > 0 ? (
            <Button variant="ghost" onPress={() => setShowClosed((v) => !v)}>
              {`${showClosed ? "Hide recently closed" : "Show recently closed"} (${closed.length})`}
            </Button>
          ) : undefined
        }
        renderItem={({ item }) => {
          if (item.kind === "closed") {
            const r = item.request;
            return (
              <View className="min-h-[52px] flex-row items-center gap-item">
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[15px] font-semibold">
                    {r.guestName} · {r.listingTitle}
                  </Text>
                  <Text className="text-[13px] text-muted-foreground">{requestWhen(r)}</Text>
                </View>
                <Text className="text-[13px] text-muted-foreground">{closedLabel(r)}</Text>
              </View>
            );
          }
          if (item.kind === "request") {
            const r = item.request;
            const next = acceptedAction(r);
            const working = busy === r.id;
            return (
              <Card>
                <View className="flex-row items-start gap-stack">
                  <View className="flex-1 gap-inline">
                    <Text className="text-[17px] font-semibold">{r.guestName}</Text>
                    <Text numberOfLines={2} className="text-[15px] text-muted-foreground">
                      {r.listingTitle}
                    </Text>
                    <Text className="text-[15px]">
                      {requestWhen(r)}
                      {r.guests ? ` · ${r.guests} ${r.guests === 1 ? "guest" : "guests"}` : ""}
                    </Text>
                    {r.servicePlace ? <Text className="text-[13px] text-muted-foreground">{r.servicePlace}</Text> : null}
                  </View>
                  <View className={r.status === "accepted" ? "rounded-full bg-primary/15 px-stack py-[2px]" : "rounded-full bg-muted px-stack py-[2px]"}>
                    <Text className={r.status === "accepted" ? "text-[13px] font-semibold text-primary" : "text-[13px] font-semibold"}>
                      {r.status === "accepted" ? "Accepted" : "Waiting"}
                    </Text>
                  </View>
                </View>
                {r.status === "requested" ? (
                  <>
                    <Text className="text-[13px] text-muted-foreground">{replyWithin(r)}</Text>
                    <View className="flex-row gap-stack">
                      <Button className="flex-1" disabled={working} onPress={() => answer(r, "accepted")}>
                        Accept
                      </Button>
                      <Button variant="tinted" className="flex-1" disabled={working} onPress={() => answer(r, "declined")}>
                        Decline
                      </Button>
                    </View>
                  </>
                ) : next === "taken" ? (
                  <>
                    <Text className="text-[13px] text-muted-foreground">Did {r.guestName} take the home? Mark it taken so others stop requesting.</Text>
                    <Button
                      variant="tinted"
                      disabled={working}
                      onPress={() => change(r.listingId, { status: "rented" }, "Marked as taken. Other waiting requests were closed and tenants were told.")}
                    >
                      Mark home as taken
                    </Button>
                  </>
                ) : next === "done" ? (
                  <Button variant="tinted" disabled={working} onPress={() => answer(r, "completed")}>
                    {r.type === "service" ? "Mark job done" : "Mark stay completed"}
                  </Button>
                ) : null}
                {r.status === "accepted" ? (
                  <Button variant="ghost" onPress={() => router.navigate("/chats")}>
                    Open chats
                  </Button>
                ) : null}
              </Card>
            );
          }
          const l = item.listing;
          const taken = l.status === "rented";
          const confirm = confirmLine(l.confirmedAt);
          const working = busy === l.id;
          return (
            <Card>
              <View className="gap-inline">
                <Text numberOfLines={2} className="text-[17px] font-semibold">
                  {l.title}
                </Text>
                <Text className="text-[13px] text-muted-foreground">
                  {segmentName(l.segment)} · {formatKes(l.priceKes)} · {[l.estate, l.county].filter(Boolean).join(", ")}
                </Text>
                <Text className={l.status === "active" ? "text-[15px] font-semibold text-primary" : "text-[15px] text-muted-foreground"}>{listingStateLine(l)}</Text>
                {l.status === "active" && l.segment !== "service" ? (
                  <Text className={confirm.stale ? "text-[13px] font-semibold text-destructive" : "text-[13px] text-muted-foreground"}>{confirm.text}</Text>
                ) : null}
                <Text className="text-[13px] text-muted-foreground">
                  {l.photos.length} {l.photos.length === 1 ? "photo" : "photos"} · {l.views} {l.views === 1 ? "view" : "views"}
                </Text>
              </View>
              {l.status === "rejected" ? null : (
                <View className="flex-row flex-wrap gap-stack">
                  {l.status === "active" && l.segment !== "service" ? (
                    <Button variant="tinted" disabled={working} onPress={() => change(l.id, { confirmAvailable: true }, "Thanks — tenants now see this home as confirmed")}>
                      Still available
                    </Button>
                  ) : null}
                  {l.segment === "service" ? null : taken ? (
                    <Button variant="tinted" disabled={working} onPress={() => change(l.id, { status: "active" }, "Available again")}>
                      Available again
                    </Button>
                  ) : (
                    <Button variant="tinted" disabled={working} onPress={() => change(l.id, { status: "rented" }, "Marked as taken")}>
                      Mark taken
                    </Button>
                  )}
                  <Button variant="tinted" onPress={() => router.push({ pathname: "/listing-form", params: { id: l.id } })}>
                    Edit
                  </Button>
                </View>
              )}
            </Card>
          );
        }}
      />
    </View>
  );
}

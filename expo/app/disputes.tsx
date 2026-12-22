import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { reasonFor, useSession } from "@/lib/account";
import { listIncomingRequests, listMyBookings, listMyDisputes, openDispute, type ListMyDisputesOutput } from "@/lib/api.gen";
import { shortDay } from "@/lib/bookings";
import { bookingTypeLabel, categoriesFor, categoryLabel, disputeStatusLabel } from "@/lib/disputes";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useMode } from "@/lib/role";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

type Dispute = ListMyDisputesOutput["disputes"][number];
interface Pick {
  id: string;
  title: string;
  line: string;
}
type Step = "select" | "booking" | "details" | "submitted";

export default function DisputesScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const mode = useMode();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = session !== null;
  const tenant = mode === "tenant";
  const [tab, setTab] = useState<"new" | "track">("new");
  const [step, setStep] = useState<Step>("select");
  const [category, setCategory] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Pick[] | null>(null);
  const [bookingsFailed, setBookingsFailed] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [disputes, setDisputes] = useState<Dispute[] | null>(null);
  const [disputesFailed, setDisputesFailed] = useState(false);

  const loadDisputes = useCallback(() => {
    setDisputesFailed(false);
    listMyDisputes()
      .then((result) => setDisputes(result.disputes))
      .catch(() => setDisputesFailed(true));
  }, []);

  // Only bookings this account took part in, on the side it is using the app as.
  const loadBookings = useCallback(() => {
    setBookingsFailed(false);
    setBookings(null);
    const rows: Promise<Pick[]> = tenant
      ? listMyBookings().then(({ bookings: mine }) =>
          mine.map((b) => ({
            id: b.id,
            title: b.listingTitle ?? "Listing no longer available",
            line: [bookingTypeLabel(b.type), shortDay(b.checkIn), b.estate].filter(Boolean).join(" · "),
          })),
        )
      : listIncomingRequests().then(({ requests }) =>
          requests.map((r) => ({
            id: r.id,
            title: r.listingTitle,
            line: [bookingTypeLabel(r.type), shortDay(r.checkIn), r.guestName].filter(Boolean).join(" · "),
          })),
        );
    rows.then(setBookings).catch(() => setBookingsFailed(true));
  }, [tenant]);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) loadDisputes();
    }, [signedIn, loadDisputes]),
  );

  if (!sessionLoading && !signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        <EmptyState
          title="Sign in to report an issue"
          description="Disputes are about a viewing, stay or service you booked through KejaSure."
          action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
        />
      </View>
    );
  }

  const send = () => {
    if (!bookingId || !category) return;
    setSending(true);
    setProblem(null);
    openDispute({ bookingId, category, ...(description.trim() ? { description: description.trim() } : {}) })
      .then(() => {
        success();
        setStep("submitted");
        loadDisputes();
      })
      .catch((error: unknown) => setProblem(reasonFor(error, "Couldn't file your dispute. Please try again.")))
      .finally(() => setSending(false));
  };

  const reset = () => {
    setStep("select");
    setCategory(null);
    setBookingId(null);
    setDescription("");
    setProblem(null);
  };

  const card = { borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
      >
        <SegmentedControl
          options={[
            { label: "Report an issue", value: "new" },
            { label: "My disputes", value: "track" },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "track" ? (
          disputes === null && !disputesFailed ? (
            <View className="gap-item" accessibilityLabel="Loading">
              {[0, 1].map((i) => (
                <View key={i} className="h-[96px] bg-muted" style={{ borderRadius: radius.card }} />
              ))}
            </View>
          ) : disputesFailed ? (
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px]">Your disputes could not be loaded.</Text>
              <Button variant="tinted" onPress={loadDisputes}>
                Retry
              </Button>
            </View>
          ) : (disputes ?? []).length === 0 ? (
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px] font-semibold">No disputes yet</Text>
              <Text className="text-center text-[15px] text-muted-foreground">An issue you report shows here with its status until it is resolved.</Text>
              <Button className="mt-stack" onPress={() => setTab("new")}>
                Report an issue
              </Button>
            </View>
          ) : (
            (disputes ?? []).map((d) => (
              <View key={d.id} className="gap-inline bg-card p-inset" style={card}>
                <View className="flex-row items-start gap-stack">
                  <Text className="flex-1 text-[15px] font-semibold">{categoryLabel(d.category)}</Text>
                  <View className="rounded-full bg-primary/15 px-stack py-[2px]">
                    <Text className="text-[13px] font-semibold text-primary">{disputeStatusLabel(d.status)}</Text>
                  </View>
                </View>
                <Text className="text-[13px] text-muted-foreground">
                  {[bookingTypeLabel(d.bookingType), d.listingTitle, d.estate].filter(Boolean).join(" · ")}
                </Text>
                {d.description ? <Text className="text-[15px]">{d.description}</Text> : null}
                {d.resolution ? (
                  <Text className="text-[15px]">
                    <Text className="text-[15px] font-semibold">Outcome: </Text>
                    {d.resolution}
                  </Text>
                ) : null}
                <Text className="text-[13px] text-muted-foreground">Filed {shortDay(d.createdAt.slice(0, 10))}</Text>
              </View>
            ))
          )
        ) : step === "select" ? (
          <>
            <Text accessibilityRole="header" className="text-[17px] font-semibold">
              What went wrong?
            </Text>
            <View>
              {categoriesFor(mode).map((c, index, list) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.label}. ${c.desc}`}
                  onPress={() => {
                    setCategory(c.id);
                    setStep("booking");
                    loadBookings();
                  }}
                  className="min-h-[64px] justify-center active:opacity-70"
                  style={{ borderBottomWidth: index === list.length - 1 ? 0 : hairline, borderBottomColor: colors.border }}
                >
                  <Text className="text-[17px]">{c.label}</Text>
                  <Text className="text-[13px] text-muted-foreground">{c.desc}</Text>
                </Pressable>
              ))}
            </View>
            <Text className="text-[13px] text-muted-foreground">
              KejaSure does not collect rent or deposits. If you are in danger, call 999 or 112 first.
            </Text>
          </>
        ) : step === "booking" ? (
          <>
            <Text accessibilityRole="header" className="text-[17px] font-semibold">
              Which booking is this about?
            </Text>
            {bookings === null && !bookingsFailed ? (
              <View className="gap-item" accessibilityLabel="Loading">
                {[0, 1, 2].map((i) => (
                  <View key={i} className="h-[60px] bg-muted" style={{ borderRadius: radius.control }} />
                ))}
              </View>
            ) : bookingsFailed ? (
              <View className="gap-stack">
                <Text className="text-[17px]">Your bookings could not be loaded.</Text>
                <Button variant="tinted" onPress={loadBookings}>
                  Retry
                </Button>
              </View>
            ) : (bookings ?? []).length === 0 ? (
              <Text className="text-[15px] text-muted-foreground">
                You have no bookings yet. A dispute is about a viewing, stay or service booked here; to flag a listing or a message, use Report on it instead.
              </Text>
            ) : (
              <View>
                {(bookings ?? []).map((b, index, list) => (
                  <Pressable
                    key={b.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: bookingId === b.id }}
                    onPress={() => setBookingId(b.id)}
                    className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
                    style={{ borderBottomWidth: index === list.length - 1 ? 0 : hairline, borderBottomColor: colors.border }}
                  >
                    <View className="flex-1">
                      <Text className={bookingId === b.id ? "text-[17px] font-semibold text-primary" : "text-[17px]"}>{b.title}</Text>
                      <Text className="text-[13px] text-muted-foreground">{b.line}</Text>
                    </View>
                    {bookingId === b.id ? <Text className="text-[17px] font-semibold text-primary">✓</Text> : null}
                  </Pressable>
                ))}
              </View>
            )}
            <View className="flex-row gap-stack">
              <Button variant="tinted" className="flex-1" onPress={reset}>
                Back
              </Button>
              <Button className={bookingId ? "flex-1" : "flex-1 opacity-50"} disabled={!bookingId} onPress={() => setStep("details")}>
                Continue
              </Button>
            </View>
          </>
        ) : step === "details" ? (
          <>
            <Text accessibilityRole="header" className="text-[17px] font-semibold">
              {category ? categoryLabel(category) : "Details"}
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Tell us what happened: dates, what was said, what you expected"
              placeholderTextColor={colors.mutedForeground}
              accessibilityLabel="What happened"
              multiline
              maxLength={2000}
              textAlignVertical="top"
              className="min-h-[140px] rounded-control bg-input p-item text-[17px] text-foreground"
            />
            <Text className="text-[13px] text-muted-foreground">Our team reads every dispute. You can follow its status under My disputes.</Text>
            {problem ? (
              <Text accessibilityRole="alert" className="text-[15px] text-destructive">
                {problem}
              </Text>
            ) : null}
            <View className="flex-row gap-stack">
              <Button variant="tinted" className="flex-1" disabled={sending} onPress={() => setStep("booking")}>
                Back
              </Button>
              <Button className={sending ? "flex-1 opacity-50" : "flex-1"} disabled={sending} onPress={send}>
                {sending ? "Sending…" : "Submit dispute"}
              </Button>
            </View>
          </>
        ) : (
          <View className="gap-item pt-group">
            <Text accessibilityRole="header" className="text-center text-[22px] font-bold">
              Dispute filed
            </Text>
            <Text className="text-center text-[17px] text-muted-foreground">We have it. You'll see its status change under My disputes as our team works on it.</Text>
            <Button
              className="mt-item"
              onPress={() => {
                reset();
                setTab("track");
              }}
            >
              Track my dispute
            </Button>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

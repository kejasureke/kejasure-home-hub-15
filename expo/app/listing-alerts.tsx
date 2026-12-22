import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip } from "@/components/Chip";
import { PickList } from "@/components/PickList";
import { EmptyState, HeaderActions, Stepper } from "@/components/native";
import { Row, RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor, useSession } from "@/lib/account";
import { createListingAlert, deleteListingAlert, listListingAlerts, type ListListingAlertsOutput } from "@/lib/api.gen";
import { kenyaLocations } from "@/lib/kenya-locations";
import { readable } from "@/lib/layout";
import { alertSegments, describeAlert, type AlertSegment } from "@/lib/notices";
import { cleanPrice } from "@/lib/provider";
import { hairline, space, useThemeColors } from "@/lib/theme";

type Alert = ListListingAlertsOutput["alerts"][number];

export default function ListingAlertsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = session !== null;
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState(false);
  const [segment, setSegment] = useState<AlertSegment>("rental");
  const [county, setCounty] = useState("");
  const [estate, setEstate] = useState("");
  const [bedrooms, setBedrooms] = useState(0);
  const [maxPrice, setMaxPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const counties = useMemo(() => kenyaLocations.map((c) => ({ value: c.name, label: c.name })), []);

  const load = useCallback(() => {
    setFailed(false);
    listListingAlerts()
      .then((result) => setAlerts(result.alerts))
      .catch(() => setFailed(true));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) load();
      else setAlerts(null);
    }, [signedIn, load]),
  );

  if (!sessionLoading && !signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <EmptyState
          title="Sign in to create alerts"
          description="Get told the moment a home that fits is listed."
          action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
        />
      </View>
    );
  }

  if (picking) {
    return (
      <PickList
        options={counties}
        selected={county}
        first={{ value: "", label: "Anywhere in Kenya" }}
        placeholder="Search counties"
        onPick={(value) => {
          setCounty(value);
          setPicking(false);
        }}
      />
    );
  }

  const save = () => {
    const price = cleanPrice(maxPrice);
    if (price && !/^\d+$/.test(price)) {
      toast.show({ message: "Enter the max price as a number, or leave it empty." });
      return;
    }
    setSaving(true);
    createListingAlert({ segment, county, estate: estate.trim(), bedrooms, maxPrice: price ? Number(price) : 0 })
      .then((alert) => {
        setAlerts((list) => [alert, ...(list ?? [])]);
        setAdding(false);
        setEstate("");
        setBedrooms(0);
        setMaxPrice("");
        toast.show({ message: "Alert saved" });
      })
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "Your alert could not be saved. Try again.") }))
      .finally(() => setSaving(false));
  };

  const remove = (alert: Alert) => {
    const before = alerts ?? [];
    setAlerts(before.filter((a) => a.id !== alert.id));
    deleteListingAlert({ id: alert.id })
      .then(() => toast.show({ message: "Alert removed" }))
      .catch((error: unknown) => {
        setAlerts(before);
        toast.show({ message: reasonFor(error, "That alert could not be removed.") });
      });
  };

  const form = (
    <View className="gap-item pb-group">
      <View className="flex-row flex-wrap gap-stack">
        {alertSegments.map((s) => (
          <Chip key={s.value} label={s.label} selected={segment === s.value} onPress={() => setSegment(s.value)} />
        ))}
      </View>
      <Row label="County" value={county || "Anywhere in Kenya"} onPress={() => setPicking(true)} />
      <Input value={estate} onChangeText={setEstate} placeholder="Estate or area (optional)" accessibilityLabel="Estate or area" autoCorrect={false} />
      <Stepper label="Bedrooms" value={bedrooms} min={0} max={6} onChange={setBedrooms} format={(v) => (v === 0 ? "Any" : String(v))} />
      <Input value={maxPrice} onChangeText={setMaxPrice} placeholder="Max price in KES (optional)" accessibilityLabel="Max price" keyboardType="number-pad" />
      <View className="flex-row gap-stack">
        <Button variant="tinted" className="flex-1" onPress={() => setAdding(false)}>
          Cancel
        </Button>
        <Button className="flex-1" disabled={saving} onPress={save}>
          {saving ? "Saving…" : "Save alert"}
        </Button>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {adding ? null : <HeaderActions actions={[{ label: "New alert", icon: "plus", onPress: () => setAdding(true) }]} />}
      <FlatList
        data={alerts ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom }}
        ListHeaderComponent={
          adding ? (
            form
          ) : (
            <Text className="pb-item text-[15px] text-muted-foreground">We notify you the moment a listing that fits goes live.</Text>
          )
        }
        ListEmptyComponent={
          adding ? undefined : alerts === null && !failed ? (
            <RowSkeleton count={3} />
          ) : failed ? (
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px]">Your alerts could not be loaded.</Text>
              <Button variant="tinted" onPress={load}>
                Retry
              </Button>
            </View>
          ) : (
            <View className="gap-stack pt-group">
              <Text className="text-center text-[17px] font-semibold">No alerts yet</Text>
              <Text className="text-center text-[15px] text-muted-foreground">Tell us what you're looking for and we'll watch for it.</Text>
              <Button className="mt-stack" onPress={() => setAdding(true)}>
                Create alert
              </Button>
            </View>
          )
        }
        renderItem={({ item, index }) => (
          <View
            className="min-h-[60px] flex-row items-center gap-item"
            style={{ borderBottomWidth: index === (alerts?.length ?? 0) - 1 ? 0 : hairline, borderBottomColor: colors.border }}
          >
            <Text className="flex-1 text-[17px]">{describeAlert(item)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Delete alert ${describeAlert(item)}`} onPress={() => remove(item)} className="min-h-[44px] min-w-[44px] items-center justify-center px-stack active:opacity-60">
              <Text className="text-[15px] font-semibold text-destructive">Remove</Text>
            </Pressable>
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}

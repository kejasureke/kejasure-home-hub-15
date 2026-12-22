import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor } from "@/lib/account";
import { rescheduleBooking } from "@/lib/api.gen";
import { dayStrip, nightsBetween, viewingTimes } from "@/lib/bookings";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { slotIsPast, timeSlots } from "@/lib/request-copy";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function Days({ title, days, value, onChange }: { title: string; days: { value: string; label: string; date: string }[]; value: string; onChange: (value: string) => void }) {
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

export default function RescheduleScreen() {
  const params = useLocalSearchParams<{ id: string; type?: string; checkIn?: string; checkOut?: string; time?: string; title?: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const stay = params.type === "short_stay";
  const days = dayStrip(14);
  const [checkIn, setCheckIn] = useState(params.checkIn ?? days[0]?.value ?? "");
  const [checkOut, setCheckOut] = useState(params.checkOut ?? "");
  const [time, setTime] = useState(params.time ?? "");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const slots = params.type === "service" ? timeSlots : viewingTimes;
  const outDays = days.filter((d) => d.value > checkIn);
  const validStay = stay && checkOut !== "" && checkOut > checkIn && nightsBetween(checkIn, checkOut) >= 1;
  const timePast = !stay && time !== "" && slotIsPast(new Date(`${checkIn}T00:00:00`), time);
  const ready = stay ? validStay : time !== "" && !timePast;

  const save = () => {
    setSaving(true);
    setProblem(null);
    rescheduleBooking({ id: params.id, checkIn, ...(stay ? { checkOut } : { time }) })
      .then(() => {
        success();
        toast.show({ message: stay ? "Stay dates changed" : "Request moved to the new time" });
        router.back();
      })
      .catch((error: unknown) => setProblem(reasonFor(error, "This request could not be moved. Try again.")))
      .finally(() => setSaving(false));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group, gap: space.inset }}>
        {params.title ? <Text className="text-[15px] text-muted-foreground">{params.title}</Text> : null}
        <Days
          title={stay ? "Check-in" : "New date"}
          days={days}
          value={checkIn}
          onChange={(value) => {
            setCheckIn(value);
            if (stay && checkOut <= value) setCheckOut("");
          }}
        />
        {stay ? (
          <Days title="Check-out" days={outDays} value={checkOut} onChange={setCheckOut} />
        ) : (
          <View className="gap-stack">
            <Text accessibilityRole="header" className="text-[17px] font-semibold">
              New time
            </Text>
            <View className="flex-row flex-wrap gap-stack">
              {slots.map((slot) => {
                const past = slotIsPast(new Date(`${checkIn}T00:00:00`), slot);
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
        <Text className="text-[13px] text-muted-foreground">
          Only a request that is still waiting can be moved. The {stay ? "host" : "lister"} sees the new {stay ? "dates" : "date and time"} on the request.
        </Text>
      </ScrollView>
      <View className="gap-stack bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
        {problem ? (
          <Text accessibilityRole="alert" className="text-center text-[15px] text-destructive">
            {problem}
          </Text>
        ) : null}
        <Button disabled={!ready || saving} className={!ready || saving ? "opacity-50" : ""} onPress={save}>
          {saving ? "Saving…" : "Save new date"}
        </Button>
      </View>
    </View>
  );
}

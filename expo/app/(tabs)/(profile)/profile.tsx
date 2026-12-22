import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { MenuRow, ModeSwitcher, Socials, VerificationRing } from "@/components/profile/Parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { formatPhone, reasonFor, signOut, useSession } from "@/lib/account";
import { getMyProfile, listMyBookings, type GetMyProfileOutput } from "@/lib/api.gen";
import { bookingsSubtitle } from "@/lib/bookings";
import { readable } from "@/lib/layout";
import { dashboardRow, isFullyVerified, menu, ringProgress, verificationRow, verificationTiers } from "@/lib/profile";
import { dashboardTitle } from "@/lib/provider";
import { unreadLabel } from "@/lib/notices";
import { usePriceDrops } from "@/lib/price-watch";
import { refreshUnread, useUnread } from "@/lib/unread";
import { setMode, useMode } from "@/lib/role";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

const firstTwoInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

export default function ProfileScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const toast = useToast();
  const mode = useMode();
  const { session, loading } = useSession();
  const [profile, setProfile] = useState<GetMyProfileOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [bookingsLine, setBookingsLine] = useState<string | null>(null);
  const signedIn = session !== null;
  const unread = useUnread();
  const newDrops = usePriceDrops().filter((drop) => !drop.seen).length;

  const load = useCallback(() => {
    setFailed(false);
    getMyProfile()
      .then(setProfile)
      .catch(() => setFailed(true));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshUnread(signedIn);
      if (!signedIn) {
        setProfile(null);
        setBookingsLine(null);
        return;
      }
      load();
      // The card keeps its plain line when the count cannot be read.
      listMyBookings()
        .then(({ bookings }) => setBookingsLine(bookingsSubtitle(bookings)))
        .catch(() => setBookingsLine(null));
    }, [signedIn, load]),
  );

  const name = profile?.fullName?.trim() ?? "";
  const isTenant = mode === "tenant";
  // Anyone signed in got here through an SMS code.
  const verified = { phone: true, id: profile?.idVerified ?? false, business: profile?.businessVerified ?? false };
  const tiers = verificationTiers(mode, verified);
  const ring = ringProgress(tiers);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: space.stack,
        paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
        gap: space.inset,
      }}
    >
      {loading || (signedIn && !profile && !failed) ? (
        <View className="flex-row items-center gap-inset" accessibilityLabel="Loading">
          <View className="h-[64px] w-[64px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[18px] w-1/2 rounded-control bg-muted" />
            <View className="h-[14px] w-2/3 rounded-control bg-muted" />
          </View>
        </View>
      ) : signedIn && failed ? (
        <View className="gap-stack">
          <Text className="text-[17px]">Your profile could not be loaded.</Text>
          <Button variant="tinted" onPress={load}>
            Retry
          </Button>
        </View>
      ) : signedIn ? (
        <View className="flex-row items-center gap-inset">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={profile?.avatarUrl ? "Change profile photo" : "Add profile photo"}
            accessibilityHint={`Verification: ${ring.completed} of ${ring.total} complete`}
            onPress={() => router.push({ pathname: "/profile-photo", params: { has: profile?.avatarUrl ? "1" : "0" } })}
            className="active:opacity-70"
          >
            <VerificationRing
              initials={firstTwoInitials(name)}
              photo={profile?.avatarUrl ?? null}
              share={ring.share}
              verified={isFullyVerified(mode, verified)}
              count={isTenant ? undefined : `${ring.completed}/${ring.total}`}
            />
          </Pressable>
          <View className="flex-1 gap-inline">
            {name ? (
              <Text className="text-[20px] font-bold">{name}</Text>
            ) : (
              <View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/name")}
                  className="min-h-[44px] justify-center active:opacity-70"
                >
                  <Text className="text-[20px] font-bold text-primary underline">Add your name</Text>
                </Pressable>
                <Text className="text-[13px] text-muted-foreground">
                  Use your real first and last name — it can't be changed later.
                </Text>
              </View>
            )}
            {profile?.phone ? <Text className="text-[15px] text-muted-foreground">{formatPhone(profile.phone)}</Text> : null}
            <View className="flex-row">
              <View className="flex-row items-center gap-inline rounded-full bg-primary/15 px-stack py-[3px]">
                <SymbolView {...symbolProps("checkmark.shield", { android: "verified_user" })} tintColor={colors.primary} size={13} />
                <Text className="text-[13px] font-semibold text-primary">Phone verified</Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View className="gap-item">
          <Text className="text-[22px] font-bold">Pata Keja, Be Sure.</Text>
          <Text className="text-[17px] text-muted-foreground">
            Sign in to request viewings and chat with landlords, hosts and service providers. Browsing is free without an account.
          </Text>
          <Button className="mt-stack" onPress={() => router.push("/sign-in")}>
            Sign in or create account
          </Button>
        </View>
      )}

      {signedIn ? <ModeSwitcher mode={mode} onChange={setMode} /> : null}

      <View className="gap-stack">
        {signedIn && !isTenant ? (
          <MenuRow item={dashboardRow.key} label={dashboardTitle[mode]} subtitle={dashboardRow.subtitle} onPress={() => router.push(dashboardRow.href)} />
        ) : null}
        {signedIn && !isTenant ? (
          <MenuRow
            item={verificationRow.key}
            label={verificationRow.label}
            subtitle={isFullyVerified(mode, verified) ? "Verified" : verificationRow.subtitle}
            onPress={() => router.push(verificationRow.href)}
          />
        ) : null}
        {menu.map((item) => (
          <MenuRow
            key={item.key}
            item={item.key}
            label={item.label}
            subtitle={item.key === "bookings" && bookingsLine ? bookingsLine : item.key === "notifications" && unread > 0 ? unreadLabel(unread) : item.key === "prices" && newDrops > 0 ? `${newDrops} new price ${newDrops === 1 ? "drop" : "drops"}` : item.subtitle}
            onPress={() => router.push(item.href)} />
        ))}
      </View>

      <Socials title="Follow us" onFail={() => toast.show({ message: "That page could not be opened." })} />

      {signedIn ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            signOut()
              .then(() => toast.show({ message: "Signed out" }))
              .catch((error: unknown) => toast.show({ message: reasonFor(error, "You could not be signed out. Try again.") }));
          }}
          className="min-h-[52px] flex-row items-center gap-item px-inset active:opacity-70"
        >
          <SymbolView {...symbolProps("rectangle.portrait.and.arrow.right", { android: "logout" })} tintColor={colors.destructive} size={20} />
          <Text className="flex-1 text-[15px] font-semibold text-destructive">Sign Out</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

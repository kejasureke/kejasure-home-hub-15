import { useFocusEffect, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Row } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { formatPhone, initials, reasonFor, signOut, useSession } from "@/lib/account";
import { getAppLinks, getMyProfile, type GetMyProfileOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const roleNames: Record<string, string> = {
  tenant: "Tenant",
  landlord: "Landlord",
  agency: "Agency",
  host: "Short-stay host",
  service_provider: "Service provider",
  admin: "Admin",
};

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const toast = useToast();
  const { session, loading } = useSession();
  const [profile, setProfile] = useState<GetMyProfileOutput | null>(null);
  const signedIn = session !== null;

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) {
        setProfile(null);
        return;
      }
      getMyProfile()
        .then(setProfile)
        .catch((error: unknown) => toast.show({ message: reasonFor(error, "Your profile could not be loaded.") }));
    }, [signedIn, toast]),
  );

  const open = (page: "privacy" | "terms") => {
    getAppLinks()
      .then((links) => WebBrowser.openBrowserAsync(links[page]))
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "That page could not be opened.") }));
  };

  const name = profile?.fullName?.trim() || "Add your name";
  const role = profile?.roles.map((r) => roleNames[r] ?? "Member").join(" · ");

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: space.stack,
        paddingBottom: space.group + clearance + (Platform.OS === "web" ? insets.bottom : 0),
      }}
    >
      {loading ? (
        <View className="h-[72px] rounded-control bg-muted" accessibilityLabel="Loading" />
      ) : signedIn ? (
        <View className="flex-row items-center gap-inset">
          <View className="h-[64px] w-[64px] items-center justify-center rounded-full bg-primary">
            <Text className="text-[22px] font-bold text-primary-foreground">{initials(profile?.fullName ?? "")}</Text>
          </View>
          <View className="flex-1 gap-inline">
            <Text className="text-[22px] font-bold">{profile ? name : " "}</Text>
            {profile?.phone ? <Text className="text-[15px] text-muted-foreground">{formatPhone(profile.phone)}</Text> : null}
            {role ? <Text className="text-[15px] text-muted-foreground">{role}</Text> : null}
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

      {signedIn ? (
        <View className="pt-group">
          <Text accessibilityRole="header" className="pb-stack text-[22px] font-bold">
            Account
          </Text>
          <Row label="Your name" value={profile?.fullName ?? undefined} onPress={() => router.push("/name")} />
          <Row
            label="Sign out"
            last
            onPress={() => {
              signOut().then(() => toast.show({ message: "Signed out" }));
            }}
          />
        </View>
      ) : null}

      <View className="pt-group">
        <Text accessibilityRole="header" className="pb-stack text-[22px] font-bold">
          About
        </Text>
        <Row label="Privacy policy" onPress={() => open("privacy")} />
        <Row label="Terms of use" last={!signedIn} onPress={() => open("terms")} />
        {signedIn ? <Row label="Delete account" destructive last onPress={() => router.push("/delete-account")} /> : null}
      </View>
    </ScrollView>
  );
}

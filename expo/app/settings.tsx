import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { ScrollView, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Toggle } from "@/components/native";
import { Row } from "@/components/Row";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor, useSession } from "@/lib/account";
import { getAppLinks } from "@/lib/api.gen";
import { lockUnavailableReason, setLock, useLock } from "@/lib/app-lock";
import { readable } from "@/lib/layout";
import { shareText } from "@/lib/profile";
import { space, useThemeColors } from "@/lib/theme";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View>
      <Text accessibilityRole="header" className="pb-inline text-[13px] font-bold uppercase text-muted-foreground">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session } = useSession();
  const lock = useLock();
  // Until the phone answers, the switch waits rather than promise a lock it may not have.
  const [lockReason, setLockReason] = useState<string | null>("Checking this phone…");
  useEffect(() => {
    void lockUnavailableReason().then(setLockReason);
  }, []);

  const open = (page: "privacy" | "terms") => {
    getAppLinks()
      .then((links) => WebBrowser.openBrowserAsync(links[page]))
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "That page could not be opened.") }));
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.group }}
    >
      <Section title="Share KejaSure">
        <Row
          label="Share with a friend"
          last
          onPress={() => {
            Share.share({ message: shareText }).catch(() => toast.show({ message: "Sharing isn't available here." }));
          }}
        />
      </Section>

      <Section title="Security">
        <Toggle
          label="App lock"
          detail={lockReason ?? "Ask for Face ID, fingerprint or your phone's passcode when KejaSure opens."}
          value={lock.enabled}
          disabled={lockReason !== null}
          onChange={(next) => {
            void setLock(next).then((changed) => {
              if (changed) toast.show({ message: next ? "App lock is on" : "App lock is off" });
            });
          }}
        />
      </Section>

      {session ? (
        <Section title="Account">
          <Row label="Notifications" onPress={() => router.push("/notifications")} />
          <Row label="Linked computers" onPress={() => router.push("/linked-computers")} />
          <Row label="Blocked users" onPress={() => router.push("/blocked")} />
          <Row label="Delete Account" destructive last onPress={() => router.push("/delete-account")} />
        </Section>
      ) : null}

      <Section title="Legal & Data">
        <Row label="Privacy policy" onPress={() => open("privacy")} />
        <Row label="Terms of use" last onPress={() => open("terms")} />
      </Section>

      <Text className="text-center text-[13px] text-muted-foreground">
        KejaSure v{Constants.expoConfig?.version ?? "1.0.0"} · Made in Kenya 🇰🇪
      </Text>
    </ScrollView>
  );
}

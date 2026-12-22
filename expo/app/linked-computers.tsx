import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { allowScanner, ScanCamera } from "@/components/ScanCamera";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor, useSession } from "@/lib/account";
import { approveComputerLink, listLinkedComputers, unlinkComputer, type ListLinkedComputersOutput } from "@/lib/api.gen";
import { lastActiveLine, parseLinkQr } from "@/lib/device-link";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

type Computer = ListLinkedComputersOutput["computers"][number];

export default function LinkedComputersScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = session !== null;
  const [computers, setComputers] = useState<Computer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [pending, setPending] = useState<{ id: string; scan: string } | null>(null);
  const [approving, setApproving] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [scanProblem, setScanProblem] = useState<string | null>(null);
  // The camera reports the same code many times a second; only the first one counts.
  const caught = useRef(false);

  const load = useCallback(() => {
    setFailed(false);
    listLinkedComputers()
      .then((result) => setComputers(result.computers))
      .catch(() => setFailed(true));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) load();
    }, [signedIn, load]),
  );

  if (!sessionLoading && !signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}>
        <EmptyState
          title="Sign in to link a computer"
          description="The KejaSure desktop app opens your account when this phone approves it."
          action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
        />
      </View>
    );
  }

  const startScan = () => {
    setScanProblem(null);
    void allowScanner().then((refused) => {
      if (refused) {
        setScanProblem(refused);
        return;
      }
      caught.current = false;
      setScanning(true);
    });
  };

  if (scanning) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScanCamera
          onCode={(text) => {
            if (caught.current) return;
            const parsed = parseLinkQr(text);
            if (!parsed) return;
            caught.current = true;
            success();
            setScanning(false);
            setPending(parsed);
          }}
        />
        <View className="gap-stack px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
          <Text className="text-center text-[17px] font-semibold">Scan the code on your computer</Text>
          <Text className="text-center text-[15px] text-muted-foreground">Open the KejaSure desktop app and point the camera at the code it shows.</Text>
          <Button variant="tinted" onPress={() => setScanning(false)}>
            Cancel
          </Button>
        </View>
      </View>
    );
  }

  const approve = () => {
    if (!pending) return;
    setApproving(true);
    approveComputerLink(pending)
      .then(({ name }) => {
        toast.show({ message: `${name} linked. Your account is opening on the computer.` });
        setPending(null);
        // The computer collects its session a moment later, and only then shows in the list.
        setTimeout(load, 4000);
      })
      .catch((error: unknown) => {
        toast.show({ message: reasonFor(error, "This computer could not be linked. Try again.") });
        setPending(null);
      })
      .finally(() => setApproving(false));
  };

  const unlink = (computer: Computer) => {
    setAsking(null);
    unlinkComputer({ id: computer.id })
      .then(() => {
        setComputers((list) => (list ?? []).filter((c) => c.id !== computer.id));
        toast.show({ message: "Computer unlinked. It will be signed out within a minute." });
      })
      .catch((error: unknown) => toast.show({ message: reasonFor(error, "This computer could not be unlinked. Try again.") }));
  };

  const card = { borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border } as const;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group + insets.bottom, gap: space.item }}
    >
      {pending ? (
        <View className="gap-stack bg-card p-inset" style={card}>
          <Text accessibilityRole="header" className="text-[20px] font-bold">
            Link this computer?
          </Text>
          <Text className="text-[15px] text-muted-foreground">
            Only approve if you are in front of the computer right now. It will get full access to your account.
          </Text>
          <View className="flex-row gap-stack pt-stack">
            <Button variant="tinted" className="flex-1" disabled={approving} onPress={() => setPending(null)}>
              Cancel
            </Button>
            <Button className={approving ? "flex-1 opacity-50" : "flex-1"} disabled={approving} onPress={approve}>
              {approving ? "Linking…" : "Approve"}
            </Button>
          </View>
        </View>
      ) : (
        <View className="gap-stack">
          <Text className="text-[17px] font-semibold">Use KejaSure on your Mac or Windows PC</Text>
          <Text className="text-[15px] text-muted-foreground">Open the KejaSure desktop app and scan the code it shows.</Text>
          <Button className="mt-stack" onPress={startScan}>
            Link a computer
          </Button>
          {scanProblem ? (
            <Text accessibilityRole="alert" className="text-[15px] text-destructive">
              {scanProblem}
            </Text>
          ) : null}
        </View>
      )}

      <Text accessibilityRole="header" className="pt-item text-[13px] font-bold uppercase text-muted-foreground">
        Linked
      </Text>
      {computers === null && !failed ? (
        <View className="h-[64px] bg-muted" style={{ borderRadius: radius.card }} accessibilityLabel="Loading" />
      ) : failed ? (
        <View className="gap-stack">
          <Text className="text-[17px]">Your linked computers could not be loaded.</Text>
          <Button variant="tinted" onPress={load}>
            Retry
          </Button>
        </View>
      ) : (computers ?? []).length === 0 ? (
        <Text className="text-[15px] text-muted-foreground">No computers linked yet.</Text>
      ) : (
        (computers ?? []).map((computer) => (
          <View key={computer.id} className="gap-stack bg-card p-inset" style={card}>
            <View className="flex-row items-center gap-item">
              <View className="flex-1">
                <Text className="text-[17px] font-semibold">{computer.name}</Text>
                <Text className="text-[13px] text-muted-foreground">{lastActiveLine(computer.lastActiveAt)}</Text>
              </View>
              {asking === computer.id ? null : (
                <Button variant="ghost" accessibilityLabel={`Unlink ${computer.name}`} onPress={() => setAsking(computer.id)}>
                  Unlink
                </Button>
              )}
            </View>
            {asking === computer.id ? (
              <View className="gap-stack">
                <Text className="text-[15px]">Unlink this computer? It will be signed out of your account.</Text>
                <View className="flex-row gap-stack">
                  <Button variant="tinted" className="flex-1" onPress={() => setAsking(null)}>
                    Keep it
                  </Button>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Yes, unlink"
                    onPress={() => unlink(computer)}
                    className="min-h-[48px] flex-1 items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
                  >
                    <Text className="text-[15px] font-semibold text-destructive-foreground">Yes, unlink</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

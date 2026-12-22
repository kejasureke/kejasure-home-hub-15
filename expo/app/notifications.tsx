import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";

import { EmptyState, HeaderActions, SwipeList } from "@/components/native";
import { RowSkeleton } from "@/components/Row";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { reasonFor, useSession } from "@/lib/account";
import { deleteNotification, listNotifications, markAllNotificationsRead, markNotificationRead, type ListNotificationsOutput } from "@/lib/api.gen";
import { noticeKind, noticeRoute, relTime, unreadLabel, type NoticeKind } from "@/lib/notices";
import { isProvider } from "@/lib/provider";
import { useMode } from "@/lib/role";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { setUnread } from "@/lib/unread";

type Notice = ListNotificationsOutput["notifications"][number];

const glyph: Record<NoticeKind, ReturnType<typeof symbolProps>> = {
  listing: symbolProps("house"),
  booking: symbolProps("calendar"),
  price: symbolProps("tag", { android: "sell" }),
  verified: symbolProps("checkmark.shield", { android: "verified_user" }),
  other: symbolProps("bell", { android: "notifications" }),
};

export default function NotificationsScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const toast = useToast();
  const mode = useMode();
  const { session, loading: sessionLoading } = useSession();
  const signedIn = session !== null;
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [failed, setFailed] = useState(false);

  const apply = useCallback((next: Notice[]) => {
    setNotices(next);
    setUnread(next.filter((n) => !n.read).length);
  }, []);

  const load = useCallback(() => {
    setFailed(false);
    listNotifications()
      .then((result) => apply(result.notifications))
      .catch(() => setFailed(true));
  }, [apply]);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) load();
      else setNotices(null);
    }, [signedIn, load]),
  );

  if (!sessionLoading && !signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <EmptyState
          title="Sign in to see your notifications"
          description="Replies to your requests and new listings that match your alerts show here."
          action={{ label: "Sign in", onPress: () => router.push("/sign-in") }}
        />
      </View>
    );
  }

  if (notices === null) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: space.margin }}>
        {failed ? (
          <View className="gap-stack pt-group">
            <Text className="text-center text-[17px]">Your notifications could not be loaded.</Text>
            <Button variant="tinted" onPress={load}>
              Retry
            </Button>
          </View>
        ) : (
          <RowSkeleton />
        )}
      </View>
    );
  }

  const unread = notices.filter((n) => !n.read).length;

  const open = (n: Notice) => {
    if (!n.read) {
      apply(notices.map((row) => (row.id === n.id ? { ...row, read: true } : row)));
      markNotificationRead({ id: n.id }).catch(() => load());
    }
    const route = noticeRoute(n.type, isProvider(mode));
    if (route === "/") router.dismissTo("/");
    else if (route) router.push(route);
  };

  const remove = (n: Notice) => {
    const before = notices;
    apply(notices.filter((row) => row.id !== n.id));
    deleteNotification({ id: n.id }).catch((error: unknown) => {
      apply(before);
      toast.show({ message: reasonFor(error, "That notification could not be removed.") });
    });
  };

  const readAll = () => {
    const before = notices;
    apply(notices.map((row) => ({ ...row, read: true })));
    markAllNotificationsRead()
      .then(() => toast.show({ message: "All marked as read" }))
      .catch((error: unknown) => {
        apply(before);
        toast.show({ message: reasonFor(error, "Could not mark them as read.") });
      });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {unread > 0 ? <HeaderActions actions={[{ label: "Mark all read", icon: "checkmark.circle", onPress: readAll }]} /> : null}
      {notices.length === 0 ? (
        <EmptyState title="No notifications yet" description="Replies to your requests and new listings that match your alerts show here." />
      ) : (
        <SwipeList
          data={notices}
          keyExtractor={(n) => n.id}
          title={unreadLabel(unread)}
          footer="Swipe a notification left to remove it."
          rowLabel={(n) => `${n.read ? "" : "Unread. "}${n.title}. ${n.body} ${relTime(n.createdAt)}`}
          onDelete={remove}
          deleteLabel="Remove"
          leading={[{ label: "Read", systemImage: "checkmark", tint: colors.primary, onPress: (n) => { if (!n.read) open({ ...n, type: "other" }); } }]}
          renderRow={(n) => (
            <Pressable accessibilityRole="button" onPress={() => open(n)} className="min-h-[60px] flex-row items-center gap-item active:opacity-70">
              <SymbolView {...glyph[noticeKind(n.type)]} tintColor={n.read ? colors.mutedForeground : colors.primary} size={22} />
              <View className="flex-1 gap-inline">
                <Text numberOfLines={2} className={n.read ? "text-[15px]" : "text-[15px] font-bold"}>
                  {n.title}
                </Text>
                {n.body ? (
                  <Text numberOfLines={3} className="text-[13px] text-muted-foreground">
                    {n.body}
                  </Text>
                ) : null}
                <Text className="text-[13px] text-muted-foreground">{relTime(n.createdAt)}</Text>
              </View>
              {n.read ? null : <View accessibilityLabel="Unread" className="h-[10px] w-[10px] rounded-full bg-primary" />}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

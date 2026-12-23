import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { Linking, Pressable, View } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { Text } from "@/components/ui/Text";
import { modes, socials, type MenuKey, type Mode, type Social } from "@/lib/profile";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Glyph = { sf: SFSymbol; android: AndroidSymbol };

const modeGlyphs: Record<Mode, Glyph> = {
  tenant: { sf: "house", android: "home" },
  landlord: { sf: "building.2", android: "apartment" },
  agency: { sf: "briefcase", android: "work" },
  stayhost: { sf: "beach.umbrella", android: "beach_access" },
  serviceprovider: { sf: "wrench.and.screwdriver", android: "build" },
};

const menuGlyphs: Record<MenuKey, Glyph> = {
  dashboard: { sf: "chart.bar", android: "bar_chart" },
  bookings: { sf: "calendar", android: "calendar_today" },
  notifications: { sf: "bell", android: "notifications" },
  alerts: { sf: "bell.badge", android: "notification_add" },
  prices: { sf: "tag", android: "sell" },
  scam: { sf: "shield.lefthalf.filled", android: "security" },
  disputes: { sf: "exclamationmark.shield", android: "gpp_maybe" },
  verification: { sf: "checkmark.shield", android: "verified_user" },
  neighborhood: { sf: "mappin.and.ellipse", android: "location_on" },
  searches: { sf: "magnifyingglass", android: "search" },
  settings: { sf: "gearshape", android: "settings" },
  help: { sf: "questionmark.circle", android: "help" },
};

/** The avatar inside a ring that fills as verification steps are done, with the count for providers. */
export function VerificationRing({
  initials,
  photo,
  share,
  verified,
  count,
}: {
  initials: string;
  /** The person's profile photo; the initials show without one. */
  photo?: string | null;
  share: number;
  verified: boolean;
  count?: string;
}) {
  const colors = useThemeColors();
  const around = 2 * Math.PI * 30;
  return (
    <View style={{ width: 64, height: 64 }}>
      <Svg width={64} height={64} viewBox="0 0 64 64" style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={32} cy={32} r={30} fill="none" stroke={colors.muted} strokeWidth={2.5} />
        <Circle
          cx={32}
          cy={32}
          r={30}
          fill="none"
          stroke={colors.primary}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={`${around * share} ${around}`}
        />
      </Svg>
      <View
        className="absolute items-center justify-center overflow-hidden bg-primary"
        style={{ top: 6, left: 6, right: 6, bottom: 6, borderRadius: radius.control }}
      >
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={150} accessibilityLabel="Profile photo" />
        ) : initials ? (
          <Text className="text-[20px] font-bold text-primary-foreground">{initials}</Text>
        ) : (
          <SymbolView {...symbolProps("person.fill")} tintColor={colors.primaryForeground} size={24} />
        )}
      </View>
      {verified ? (
        <View
          className="absolute items-center justify-center rounded-full bg-primary"
          style={{ right: -4, bottom: -4, width: 24, height: 24, borderWidth: 2, borderColor: colors.background }}
        >
          <SymbolView {...symbolProps("checkmark.shield.fill", { android: "verified_user" })} tintColor={colors.primaryForeground} size={13} />
        </View>
      ) : null}
      {photo === undefined ? null : (
        <View
          className="absolute items-center justify-center rounded-full bg-card"
          style={{ right: -4, top: -4, width: 22, height: 22, borderWidth: hairline, borderColor: colors.border }}
        >
          <SymbolView {...symbolProps("camera.fill", { android: "photo_camera" })} tintColor={colors.primary} size={12} />
        </View>
      )}
      {count ? (
        <View
          className="absolute rounded-full bg-card px-[6px] py-[1px]"
          style={{ left: -4, top: -4, borderWidth: hairline, borderColor: colors.border }}
        >
          <Text className="text-[11px] font-bold text-primary">{count}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** "Active Mode": five ways to use the app, one lit. */
export function ModeSwitcher({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  const colors = useThemeColors();
  const active = modes.find((m) => m.id === mode)?.label ?? "Tenant";
  return (
    <View className="gap-item bg-card p-inset" style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}>
      <View className="flex-row items-center gap-item">
        <View className="flex-1">
          <Text className="text-[15px] font-semibold">Active Mode</Text>
          <Text className="text-[13px] text-muted-foreground">Switch how you use KejaSure</Text>
        </View>
        <View className="flex-row items-center gap-inline rounded-full bg-primary/15 px-stack py-[3px]">
          <SymbolView {...symbolProps("arrow.triangle.2.circlepath")} tintColor={colors.primary} size={12} />
          <Text className="text-[13px] font-semibold text-primary">{active}</Text>
        </View>
      </View>
      <View className="flex-row gap-[6px]">
        {modes.map((m) => {
          const selected = m.id === mode;
          const glyph = modeGlyphs[m.id];
          return (
            <Pressable
              key={m.id}
              accessibilityRole="button"
              accessibilityLabel={`${m.label} mode`}
              accessibilityState={{ selected }}
              onPress={() => onChange(m.id)}
              className={cn("min-h-[56px] flex-1 items-center justify-center gap-inline py-stack active:opacity-70", selected ? "bg-primary" : "bg-muted")}
              style={{ borderRadius: radius.control }}
            >
              <SymbolView
                {...symbolProps(glyph.sf, { android: glyph.android })}
                tintColor={selected ? colors.primaryForeground : colors.mutedForeground}
                size={18}
              />
              <Text numberOfLines={1} className={cn("text-[11px] font-semibold", selected ? "text-primary-foreground" : "text-muted-foreground")}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** A menu card as on the website: icon tile, label over a subtitle, chevron. */
export function MenuRow({ item, label, subtitle, onPress }: { item: MenuKey; label: string; subtitle: string; onPress: () => void }) {
  const colors = useThemeColors();
  const glyph = menuGlyphs[item];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${subtitle}`}
      onPress={onPress}
      className="min-h-[68px] flex-row items-center gap-item bg-card p-inset active:opacity-80"
      style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
    >
      <View className="h-[40px] w-[40px] items-center justify-center bg-muted" style={{ borderRadius: radius.control }}>
        <SymbolView {...symbolProps(glyph.sf, { android: glyph.android })} tintColor={colors.primary} size={20} />
      </View>
      <View className="flex-1">
        <Text className="text-[15px] font-semibold">{label}</Text>
        <Text className="text-[13px] text-muted-foreground">{subtitle}</Text>
      </View>
      <SymbolView {...symbolProps("chevron.right")} tintColor={colors.mutedForeground} size={16} />
    </Pressable>
  );
}

function SocialMark({ name, color }: { name: Social; color: string }) {
  if (name === "Instagram") {
    return (
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Rect width={20} height={20} x={2} y={2} rx={5} ry={5} />
        <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <Line x1={17.5} x2={17.51} y1={6.5} y2={6.5} />
      </Svg>
    );
  }
  const paths: Record<Exclude<Social, "Instagram">, string> = {
    TikTok:
      "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.18 8.18 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15z",
    Facebook: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z",
    X: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  };
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill={color}>
      <Path d={paths[name]} />
    </Svg>
  );
}

/** The four social accounts, each opening in its own app or the browser. */
export function Socials({ title, onFail }: { title: string; onFail: () => void }) {
  const colors = useThemeColors();
  return (
    <View className="gap-item bg-card p-inset" style={{ borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}>
      <Text className="text-[13px] font-semibold text-muted-foreground">{title}</Text>
      <View className="flex-row items-center justify-center gap-inset">
        {socials.map((social) => (
          <Pressable
            key={social.label}
            accessibilityRole="link"
            accessibilityLabel={social.label}
            onPress={() => {
              Linking.openURL(social.href).catch(onFail);
            }}
            className="h-[44px] w-[44px] items-center justify-center bg-muted active:opacity-70"
            style={{ borderRadius: radius.control }}
          >
            <SocialMark name={social.label} color={colors.mutedForeground} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

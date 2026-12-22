import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

/** A pill that toggles: 44pt to touch, the fill on the inner shape so it can stay compact. */
export function Chip({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className="min-h-[44px] justify-center active:opacity-70"
    >
      <View className={cn("rounded-full px-inset py-stack", selected ? "bg-primary" : "bg-muted")}>
        <Text className={cn("text-[15px] font-semibold", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
      </View>
    </Pressable>
  );
}

/** A square category tile: emoji over a short label, as on the website's category rails. */
export function CategoryTile({ icon, label, selected, onPress }: { icon: string; label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[64px] min-w-[68px] items-center justify-center gap-inline rounded-control px-item py-stack active:opacity-70", selected ? "bg-primary/20" : "bg-muted")}
    >
      <Text className="text-[20px] leading-[26px]">{icon}</Text>
      <Text className={cn("text-[13px] font-semibold", selected ? "text-primary" : "text-muted-foreground")}>{label}</Text>
    </Pressable>
  );
}

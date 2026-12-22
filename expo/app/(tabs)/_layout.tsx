import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { accent, accentTint, tabs } from "@/lib/tabs";

// Without this the phone opens on the first tab folder by name, which is Chats; Quick view was unaffected because its address names Home.
export const unstable_settings = { anchor: "(homes)" };

// Icon-only by the owner's choice; each tab keeps its title for screen readers.
export default function TabsLayout() {
  const platform = usePlatformTabsOptions();
  return (
    <NativeTabs {...platform} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="unlabeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          {tab.image ? <NativeTabs.Trigger.Icon sf={tab.sf} src={tab.image} renderingMode="template" /> : <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />}
          <NativeTabs.Trigger.Label hidden>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}

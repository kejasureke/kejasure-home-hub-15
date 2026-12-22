// One floating capsule bar on iPhone, Android and Quick view, by the owner's choice: no platform gets its own bar.
export { FloatingTabsLayout as default } from "@/components/FloatingTabsLayout";

// Without this the phone opens on the first tab folder by name, which is Chats; Quick view was unaffected because its address names Home.
export const unstable_settings = { anchor: "(homes)" };

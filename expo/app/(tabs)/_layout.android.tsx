// Android draws the same floating capsule bar as Quick view, by the owner's choice.
export { FloatingTabsLayout as default } from "@/components/FloatingTabsLayout";

// Without this the phone opens on the first tab folder by name, which is Chats.
export const unstable_settings = { anchor: "(homes)" };

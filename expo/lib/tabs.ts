import type { AndroidSymbol, SFSymbol } from "expo-symbols";

// One list for the phone's tab bar and Quick view's, so they cannot drift apart.
export const accent = "#3aa869";
export const accentTint = "#1d3a2a";

export const tabs: {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}[] = [
  { name: "(homes)", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "(explore)", title: "Explore", sf: { default: "safari", selected: "safari.fill" }, md: "explore", web: "explore" },
  { name: "(saved)", title: "Saved", sf: { default: "heart", selected: "heart.fill" }, md: "favorite", web: "favorite" },
  { name: "(chats)", title: "Chats", sf: { default: "bubble", selected: "bubble.fill" }, md: "chat_bubble", web: "chat_bubble" },
  { name: "(profile)", title: "Profile", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

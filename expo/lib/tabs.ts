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
  { name: "(homes)", title: "Homes", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "(saved)", title: "Saved", sf: { default: "heart", selected: "heart.fill" }, md: "favorite", web: "favorite" },
];

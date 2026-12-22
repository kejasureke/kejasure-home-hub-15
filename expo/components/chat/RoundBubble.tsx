import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";

/** The round speech bubble the website uses for Chats; Material has no round one, so Quick view draws it. */
export function RoundBubble({ color, size, filled = false }: { color: ColorValue; size: number; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : "none"} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </Svg>
  );
}

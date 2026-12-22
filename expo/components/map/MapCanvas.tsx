import { requireOptionalNativeModule } from "expo";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { mapCentre, type MapPin } from "@/lib/map-pins";
import { useThemeColors } from "@/lib/theme";

// The map arrives with a new build of the app: an older build has no map inside it, and loading it there would close the app.
const maps = requireOptionalNativeModule("ExpoMaps") ? (require("expo-maps") as typeof import("expo-maps")) : null;
// Google's map draws nothing on Android without the owner's key in app.json.
const androidKey = Constants.expoConfig?.android?.config?.googleMaps?.apiKey;

/** False where no real map can be drawn; the Map screen then lists the same places. */
export const mapAvailable = maps !== null && (Platform.OS === "ios" || (Platform.OS === "android" && Boolean(androidKey)));

const camera = { coordinates: mapCentre, zoom: 11.5 };

/** Apple Maps on iPhone, Google Maps on Android, with one pin per home or provider. */
export function MapCanvas({ pins, onSelect, showMe = false }: { pins: MapPin[]; onSelect: (id: string | null) => void; showMe?: boolean }) {
  const colors = useThemeColors();
  if (!maps || !mapAvailable) return null;
  if (Platform.OS === "ios") {
    return (
      <maps.AppleMaps.View
        style={{ flex: 1 }}
        cameraPosition={camera}
        colorScheme={maps.AppleMaps.MapColorScheme.DARK}
        properties={{ isMyLocationEnabled: showMe }}
        uiSettings={{ compassEnabled: true, myLocationButtonEnabled: showMe, scaleBarEnabled: false, togglePitchEnabled: false }}
        markers={pins.map((pin) => ({
          id: pin.id,
          coordinates: { latitude: pin.latitude, longitude: pin.longitude },
          title: pin.title,
          systemImage: pin.kind === "service" ? "wrench.and.screwdriver.fill" : pin.kind === "shortstay" ? "bed.double.fill" : "house.fill",
          tintColor: pin.kind === "rental" ? colors.board : pin.kind === "shortstay" ? colors.gold : colors.mutedForeground,
        }))}
        onMarkerClick={(marker) => onSelect(marker.id ?? null)}
        onMapClick={() => onSelect(null)}
      />
    );
  }
  return (
    <maps.GoogleMaps.View
      style={{ flex: 1 }}
      cameraPosition={camera}
      colorScheme={maps.GoogleMaps.MapColorScheme.DARK}
      properties={{ isMyLocationEnabled: showMe }}
      uiSettings={{ compassEnabled: true, myLocationButtonEnabled: showMe, mapToolbarEnabled: false, zoomControlsEnabled: false }}
      markers={pins.map((pin) => ({
        id: pin.id,
        coordinates: { latitude: pin.latitude, longitude: pin.longitude },
        title: pin.title,
        snippet: pin.home?.title ?? pin.provider?.category,
      }))}
      onMarkerClick={(marker) => onSelect(marker.id ?? null)}
      onMapClick={() => onSelect(null)}
    />
  );
}

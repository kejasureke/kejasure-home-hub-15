export interface Spot {
  latitude: number;
  longitude: number;
}

/** Kenya's outline as a box: a pin outside it is not a place a listing here can be. */
export function isInKenya(spot: Spot): boolean {
  return spot.latitude >= -4.9 && spot.latitude <= 5.1 && spot.longitude >= 33.8 && spot.longitude <= 42;
}

export function spotLabel(spot: Spot): string {
  return `${spot.latitude.toFixed(5)}, ${spot.longitude.toFixed(5)}`;
}

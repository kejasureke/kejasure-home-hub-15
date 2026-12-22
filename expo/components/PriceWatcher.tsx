import { useEffect } from "react";

import { useListings } from "@/lib/listings";
import { checkPrices } from "@/lib/price-watch";
import { useSavedIds } from "@/lib/saved";

/** Draws nothing: compares saved homes with today's prices whenever either changes. */
export function PriceWatcher() {
  const listings = useListings();
  // Saving or removing a home runs the check again.
  const saved = useSavedIds();
  useEffect(() => {
    void checkPrices(listings);
  }, [saved, listings]);
  return null;
}

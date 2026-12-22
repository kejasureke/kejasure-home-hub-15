// The website's Disputes & Safety wording. Tenants never pay, so their issues are about homes, people and safety.
export interface DisputeCategory {
  id: string;
  label: string;
  desc: string;
}

export const tenantCategories: DisputeCategory[] = [
  { id: "listing-mismatch", label: "Home doesn't match the listing", desc: "Photos, price or amenities differ from what you saw" },
  { id: "fake-listing", label: "Home looks fake or double-listed", desc: "The home isn't real, or it's posted by several people" },
  { id: "no-response", label: "Landlord or caretaker isn't responding", desc: "Accepted, but nobody replies or picks up" },
  { id: "money-demand", label: "Asked to pay outside KejaSure", desc: "Cash, mobile money or a deposit demanded before you agreed" },
  { id: "viewing-issue", label: "Viewing went wrong", desc: "Home was occupied, unavailable, or a viewing fee was demanded" },
  { id: "safety", label: "Safety concern", desc: "You felt unsafe at a viewing or with a person" },
];

export const providerCategories: DisputeCategory[] = [
  { id: "tenant-no-show", label: "A booking didn't show up", desc: "The person booked a viewing or stay, then never came" },
  { id: "spam-bookings", label: "Fake or spam requests", desc: "Repeated requests from someone who isn't real" },
  { id: "abuse", label: "Abusive messages", desc: "A user is harassing, threatening or insulting you" },
  { id: "copied-listing", label: "My listing was copied", desc: "Your photos or details appear under someone else's home" },
  { id: "unfair-review", label: "Unfair or fake review", desc: "A review left by someone who never booked with you" },
  { id: "billing", label: "Payment or billing issue", desc: "Double charge, wrong amount or missing receipt" },
  { id: "safety", label: "Safety concern", desc: "You feel unsafe about a user or a visit to your property" },
];

export function categoriesFor(mode: string): DisputeCategory[] {
  return mode === "tenant" ? tenantCategories : providerCategories;
}

/** The label for a stored category, whichever side filed it. */
export function categoryLabel(id: string): string {
  return [...tenantCategories, ...providerCategories].find((c) => c.id === id)?.label ?? "Other issue";
}

export function disputeStatusLabel(status: string): string {
  switch (status) {
    case "open":
      return "Received";
    case "reviewing":
      return "Reviewing";
    case "resolved":
      return "Resolved";
    case "closed":
      return "Closed";
    default:
      return "Received";
  }
}

export function bookingTypeLabel(type: string | null): string {
  return type === "short_stay" ? "Short stay" : type === "service" ? "Service" : "Viewing";
}

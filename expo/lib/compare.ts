import type { Listing } from "./listings";
import { formatKes } from "./money";

export type Verdict = "better" | "worse" | "equal";

/** Lower wins for costs, higher wins for rooms and ratings; a missing figure never wins or loses. */
function byNumber(value: number | undefined, other: number | undefined, lowerIsBetter: boolean): Verdict {
  if (value == null || other == null || value === other) return "equal";
  if (lowerIsBetter) return value < other ? "better" : "worse";
  return value > other ? "better" : "worse";
}

function byYes(value: boolean | undefined, other: boolean | undefined): Verdict {
  if (!!value === !!other) return "equal";
  return value ? "better" : "worse";
}

export interface CompareRow {
  label: string;
  render: (p: Listing) => string;
  compare?: (p: Listing, other: Listing) => Verdict;
}

/** The same thirteen rows, in the same order, as the website's comparison. */
export const compareRows: CompareRow[] = [
  { label: "Price", render: (p) => `${formatKes(p.price)}${p.priceUnit}`, compare: (p, o) => byNumber(p.price, o.price, true) },
  { label: "Location", render: (p) => `${p.estate}, ${p.county}` },
  { label: "Bedrooms", render: (p) => `${p.bedrooms}`, compare: (p, o) => byNumber(p.bedrooms, o.bedrooms, false) },
  { label: "Bathrooms", render: (p) => `${p.bathrooms}`, compare: (p, o) => byNumber(p.bathrooms, o.bathrooms, false) },
  { label: "Size", render: (p) => p.size || "–" },
  { label: "Floor", render: (p) => p.floor || "–" },
  { label: "Deposit", render: (p) => (p.deposit ? formatKes(p.deposit) : "–"), compare: (p, o) => byNumber(p.deposit, o.deposit, true) },
  { label: "Furnished", render: (p) => (p.furnished ? "Yes ✓" : "No"), compare: (p, o) => byYes(p.furnished, o.furnished) },
  { label: "Pet Friendly", render: (p) => (p.petFriendly ? "Yes 🐾" : "No"), compare: (p, o) => byYes(p.petFriendly, o.petFriendly) },
  { label: "Verified", render: (p) => (p.verified ? "Yes ✓" : "No"), compare: (p, o) => byYes(p.verified, o.verified) },
  { label: "Response Time", render: (p) => p.landlordResponseTime || "–" },
  { label: "Rating", render: (p) => (p.rating ? `${p.rating} ⭐` : "–"), compare: (p, o) => byNumber(p.rating, o.rating, false) },
  { label: "Move-in", render: (p) => p.moveInDate || "–" },
];

export interface CompareResult {
  scoreA: number;
  scoreB: number;
  /** Undefined when both homes score the same. */
  winner: Listing | undefined;
}

/** One point per row a home wins, plus one for each amenity the other home lacks. */
export function compareHomes(a: Listing, b: Listing): CompareResult {
  let scoreA = 0;
  let scoreB = 0;
  for (const row of compareRows) {
    const verdict = row.compare?.(a, b);
    if (verdict === "better") scoreA++;
    else if (verdict === "worse") scoreB++;
  }
  scoreA += a.amenities.filter((x) => !b.amenities.includes(x)).length;
  scoreB += b.amenities.filter((x) => !a.amenities.includes(x)).length;
  return { scoreA, scoreB, winner: scoreA > scoreB ? a : scoreB > scoreA ? b : undefined };
}

import { formatKes, type Listing } from "./listings";
import type { ServiceProvider } from "./sample-services";

export interface Match {
  home: Listing;
  confidence: number;
  reasons: string[];
}

export interface Recommendation {
  title: string;
  description: string;
}

function parse(query: string) {
  const q = query.toLowerCase();
  const amount = (m: RegExpMatchArray | null) => {
    const n = m?.[1] ? parseInt(m[1], 10) : null;
    return n !== null && n < 1000 ? n * 1000 : n;
  };
  const bed = q.match(/(\d)\s*(?:bed|br|bedroom)/);
  const places = ["kilimani", "westlands", "karen", "south b", "nyali", "roysambu", "gigiri", "upper hill", "diani", "mombasa", "nairobi"];
  const amenities: string[] = [];
  if (q.includes("parking")) amenities.push("Parking");
  if (q.includes("pool") || q.includes("swimming")) amenities.push("Swimming Pool");
  if (q.includes("gym")) amenities.push("Gym");
  return {
    bedrooms: bed?.[1] ? parseInt(bed[1], 10) : null,
    maxPrice: amount(q.match(/(?:under|below|less than|max|budget)\s*(?:kes\s*)?(\d+)k?/i)),
    minPrice: amount(q.match(/(?:above|over|more than|min|from)\s*(?:kes\s*)?(\d+)k?/i)),
    location: places.find((l) => q.includes(l)) ?? null,
    furnished: q.includes("furnished"),
    pets: q.includes("pet") || q.includes("dog") || q.includes("cat"),
    corporate: q.includes("corporate") || q.includes("expat") || q.includes("serviced"),
    shortStay: q.includes("night") || q.includes("stay") || q.includes("airbnb") || q.includes("short"),
    amenities,
  };
}

/** The website's matching rules: score each home against what the sentence asks for. */
export function matchHomes(query: string, homes: Listing[], services: ServiceProvider[]): { matches: Match[]; recommendations: Recommendation[] } {
  const want = parse(query);
  const scored: Match[] = [];
  for (const p of homes) {
    let score = 50;
    const reasons: string[] = [];
    if (want.shortStay && p.type === "shortstay") {
      score += 15;
      reasons.push("Short stay match");
    } else if (!want.shortStay && p.type === "rental") score += 10;
    if (want.bedrooms !== null) {
      if (p.bedrooms === want.bedrooms) {
        score += 20;
        reasons.push(`${want.bedrooms} bedroom match`);
      } else if (Math.abs(p.bedrooms - want.bedrooms) === 1) {
        score += 5;
        reasons.push("Close bedroom count");
      } else score -= 10;
    }
    if (want.maxPrice !== null) {
      if (p.price <= want.maxPrice) {
        score += 20;
        reasons.push(`Within budget (${formatKes(want.maxPrice)})`);
      } else if (p.price <= want.maxPrice * 1.15) {
        score += 5;
        reasons.push("Slightly above budget");
      } else score -= 15;
    }
    if (want.minPrice !== null && p.price >= want.minPrice) score += 5;
    if (want.location && (p.estate.toLowerCase().includes(want.location) || p.county.toLowerCase().includes(want.location))) {
      score += 25;
      reasons.push(`Located in ${p.estate}`);
    }
    for (const a of want.amenities) {
      if (p.amenities.includes(a)) {
        score += 5;
        reasons.push(`Has ${a}`);
      }
    }
    if (want.furnished && p.furnished) {
      score += 10;
      reasons.push("Furnished");
    }
    if (want.pets && p.petFriendly) {
      score += 10;
      reasons.push("Pet friendly 🐾");
    }
    if (want.corporate && p.corporate) {
      score += 15;
      reasons.push("Corporate/Expat housing");
    }
    if (p.verified) {
      score += 5;
      reasons.push("Verified listing");
    }
    if (p.rating && p.rating >= 4.5) {
      score += 5;
      reasons.push(`Highly rated (${p.rating}★)`);
    }
    const confidence = Math.min(98, Math.max(15, score));
    if (confidence > 30) scored.push({ home: p, confidence, reasons });
  }
  scored.sort((a, b) => b.confidence - a.confidence);

  const recommendations: Recommendation[] = [];
  const top = scored[0];
  if (top) {
    const nearby = homes.filter((p) => p.estate !== top.home.estate && p.county === top.home.county && !scored.some((s) => s.home.id === p.id));
    if (nearby[0]) {
      recommendations.push({
        title: `Also consider ${nearby[0].estate}`,
        description: `Similar area with ${nearby.length} more listing${nearby.length > 1 ? "s" : ""} nearby`,
      });
    }
  }
  const movers = services.filter((s) => s.category === "Movers" || s.category === "Cleaners").slice(0, 2);
  if (movers.length > 0) {
    recommendations.push({ title: "Move-in services available", description: `${movers.map((s) => s.name).join(", ")} ready to help` });
  }
  recommendations.push({
    title: "Pro tip",
    description: "Try being more specific — mention amenities, budget, or location for better matches",
  });
  return { matches: scored.slice(0, 6), recommendations };
}

export const suggestedQueries = [
  "Need a 1 bedroom in Nyali under 20k with parking",
  "Furnished 2BR in Kilimani with gym and pool",
  "Corporate serviced apartment in Gigiri",
  "Short stay in Diani near the beach under 15k/night",
  "Affordable bedsitter near TRM under 15k",
  "Pet-friendly 2 bedroom in Karen",
];

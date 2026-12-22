import { supabase } from "@/integrations/supabase/client";
import type { Property } from "@/data/mockData";

/** A listing counts as recently confirmed for this many days after the owner taps "Still available". */
export const CONFIRM_FRESH_DAYS = 7;
const DAY = 86_400_000;

export type ConfirmState = "fresh" | "stale" | "unknown";

/** Sample homes have no confirmation time ("unknown"); published homes always have one. */
export function confirmState(confirmedAt?: string | null, now = Date.now()): ConfirmState {
  if (!confirmedAt) return "unknown";
  const at = Date.parse(confirmedAt);
  if (!Number.isFinite(at)) return "unknown";
  return now - at <= CONFIRM_FRESH_DAYS * DAY ? "fresh" : "stale";
}

/** Whole days since the last confirmation (0 = today). */
export function daysSinceConfirmed(confirmedAt?: string | null, now = Date.now()) {
  if (!confirmedAt) return null;
  const at = Date.parse(confirmedAt);
  return Number.isFinite(at) ? Math.max(0, Math.floor((now - at) / DAY)) : null;
}

/** Badge text from the real median first-reply time; null when too slow to advertise or not enough data. */
export function replyLabel(medianMinutes?: number | null): string | null {
  if (medianMinutes == null || medianMinutes < 0) return null;
  if (medianMinutes <= 60) return "Usually replies within an hour";
  if (medianMinutes <= 24 * 60) return "Usually replies within a day";
  if (medianMinutes <= 3 * 24 * 60) return "Usually replies within 3 days";
  return null;
}

export function replySpeed(medianMinutes?: number | null): "fast" | "moderate" | "slow" {
  if (medianMinutes == null) return "moderate";
  return medianMinutes <= 60 ? "fast" : medianMinutes <= 24 * 60 ? "moderate" : "slow";
}

export interface ReplyStats { answered: number; medianMinutes: number }

/** Reply stats per owner, only for owners with at least 3 answered requests in 90 days. */
export async function fetchReplyStats(ownerIds: string[]): Promise<Record<string, ReplyStats>> {
  const ids = [...new Set(ownerIds.filter(Boolean))].slice(0, 200);
  if (!ids.length) return {};
  const { data, error } = await supabase.rpc("provider_response_stats", { _owner_ids: ids });
  if (error || !data) return {};
  const out: Record<string, ReplyStats> = {};
  (data as { owner_id: string; answered: number; median_minutes: number }[]).forEach((r) => {
    out[r.owner_id] = { answered: r.answered, medianMinutes: r.median_minutes };
  });
  return out;
}

/** Universities and colleges in Kenya with the estates or towns students usually rent in. */
export const CAMPUSES: { id: string; name: string; estates: string[] }[] = [
  { id: "uon", name: "University of Nairobi", estates: ["Ngara", "Parklands", "Westlands", "Kileleshwa", "Kilimani", "Upper Hill", "Pangani", "Lower Kabete", "Kikuyu", "Chiromo"] },
  { id: "ku", name: "Kenyatta University", estates: ["Kahawa Wendani", "Kahawa Sukari", "Kahawa", "Githurai", "Githurai 44", "Githurai 45", "Ruiru", "Kenyatta Road", "Kamakis"] },
  { id: "jkuat", name: "Jomo Kenyatta University (JKUAT)", estates: ["Juja", "Gate C", "Highpoint", "Juja Farm", "Kalimoni"] },
  { id: "moi", name: "Moi University", estates: ["Kesses", "Eldoret", "Kapsoya", "Elgon View", "Annex"] },
  { id: "egerton", name: "Egerton University", estates: ["Njoro", "Nakuru", "Milimani", "Kenlands"] },
  { id: "maseno", name: "Maseno University", estates: ["Maseno", "Kisumu", "Mamboleo"] },
  { id: "tuk", name: "Technical University of Kenya", estates: ["Ngara", "South B", "Pangani", "CBD", "Nairobi CBD", "Railways"] },
  { id: "tum", name: "Technical University of Mombasa", estates: ["Tudor", "Mombasa", "Nyali", "Kizingo", "Bamburi"] },
  { id: "mmust", name: "Masinde Muliro University (MMUST)", estates: ["Kakamega", "Lurambi", "Amalemba"] },
  { id: "dekut", name: "Dedan Kimathi University (DeKUT)", estates: ["Nyeri", "Kiganjo", "Ruring'u"] },
  { id: "mku_public", name: "Multimedia University of Kenya", estates: ["Rongai", "Ongata Rongai", "Magadi Road", "Langata"] },
  { id: "cuk", name: "Co-operative University of Kenya", estates: ["Karen", "Ngong Road", "Dagoretti", "Kerarapon"] },
  { id: "kabianga", name: "University of Kabianga", estates: ["Kericho", "Kabianga"] },
  { id: "karatina", name: "Karatina University", estates: ["Karatina"] },
  { id: "chuka", name: "Chuka University", estates: ["Chuka"] },
  { id: "kisii", name: "Kisii University", estates: ["Kisii", "Jogoo"] },
  { id: "laikipia", name: "Laikipia University", estates: ["Nyahururu", "Marmanet"] },
  { id: "meru", name: "Meru University of Science and Technology", estates: ["Meru", "Nchiru"] },
  { id: "mksu", name: "Machakos University", estates: ["Machakos"] },
  { id: "seku", name: "South Eastern Kenya University", estates: ["Kitui", "Kwa Vonza"] },
  { id: "kibu", name: "Kibabii University", estates: ["Bungoma", "Kibabii"] },
  { id: "kyu", name: "Kirinyaga University", estates: ["Kutus", "Kerugoya"] },
  { id: "mut", name: "Murang'a University of Technology", estates: ["Murang'a"] },
  { id: "embu", name: "University of Embu", estates: ["Embu"] },
  { id: "pu", name: "Pwani University", estates: ["Kilifi"] },
  { id: "uoe", name: "University of Eldoret", estates: ["Eldoret", "Chepkoilel", "Kimumu"] },
  { id: "rongo", name: "Rongo University", estates: ["Rongo"] },
  { id: "jooust", name: "Jaramogi Oginga Odinga University (JOOUST)", estates: ["Bondo"] },
  { id: "mmu_tharaka", name: "Tharaka University", estates: ["Marimanti", "Gatunga"] },
  { id: "garissa", name: "Garissa University", estates: ["Garissa"] },
  { id: "tmu", name: "Taita Taveta University", estates: ["Voi"] },
  { id: "kafu", name: "Kaimosi Friends University", estates: ["Kaimosi"] },
  { id: "alupe", name: "Alupe University", estates: ["Busia", "Alupe"] },
  { id: "ttu_kenya", name: "Tom Mboya University", estates: ["Homa Bay"] },
  { id: "turkana", name: "Turkana University College", estates: ["Lodwar"] },
  { id: "bomet", name: "Bomet University College", estates: ["Bomet"] },
  { id: "koitaleel", name: "Koitaleel Samoei University College", estates: ["Mosoriot"] },
  { id: "nyandarua", name: "Nyandarua University College", estates: ["Ol Kalou"] },
  { id: "mu_kisii", name: "Kisii National Polytechnic", estates: ["Kisii"] },
  { id: "strathmore", name: "Strathmore University", estates: ["Madaraka", "South C", "Nairobi West", "Langata", "Ole Sereni"] },
  { id: "usiu", name: "USIU-Africa", estates: ["Roysambu", "Kasarani", "Zimmerman", "Thome", "Garden Estate", "Mirema"] },
  { id: "mku", name: "Mount Kenya University", estates: ["Thika", "Makongeni", "Section 9"] },
  { id: "daystar", name: "Daystar University", estates: ["Athi River", "Mlolongo", "Valley Road"] },
  { id: "cuea", name: "Catholic University of Eastern Africa (CUEA)", estates: ["Karen", "Langata", "Bogani"] },
  { id: "anu", name: "Africa Nazarene University", estates: ["Rongai", "Ongata Rongai"] },
  { id: "kemu", name: "Kenya Methodist University (KeMU)", estates: ["Meru", "Nairobi CBD"] },
  { id: "kca", name: "KCA University", estates: ["Ruaraka", "Thika Road", "Kasarani"] },
  { id: "zetech", name: "Zetech University", estates: ["Ruiru", "Mang'u"] },
  { id: "kabarak", name: "Kabarak University", estates: ["Kabarak", "Nakuru"] },
  { id: "baraton", name: "University of Eastern Africa, Baraton", estates: ["Kapsabet", "Baraton"] },
  { id: "scott", name: "Scott Christian University", estates: ["Machakos"] },
  { id: "riara", name: "Riara University", estates: ["Mbagathi", "Kilimani"] },
  { id: "pac", name: "Pan Africa Christian University", estates: ["Roysambu", "Lumumba Drive"] },
  { id: "st_pauls", name: "St. Paul's University", estates: ["Limuru"] },
  { id: "aiu", name: "Africa International University", estates: ["Karen"] },
  { id: "tangaza", name: "Tangaza University", estates: ["Karen", "Langata"] },
  { id: "gretsa", name: "Gretsa University", estates: ["Thika"] },
  { id: "kiriri", name: "Kiriri Women's University", estates: ["Mwiki", "Kasarani"] },
  { id: "lukenya", name: "Lukenya University", estates: ["Mtito Andei"] },
  { id: "umma", name: "Umma University", estates: ["Kajiado"] },
  { id: "amref", name: "Amref International University", estates: ["Langata"] },
  { id: "adventist", name: "Adventist University of Africa", estates: ["Ongata Rongai"] },
  { id: "presbyterian", name: "Presbyterian University of East Africa", estates: ["Kikuyu"] },
  { id: "great_lakes", name: "Great Lakes University of Kisumu", estates: ["Kisumu"] },
  { id: "kag", name: "KAG East University", estates: ["Ruai"] },
  { id: "east_africa", name: "The East African University", estates: ["Kitengela"] },
  { id: "management", name: "Management University of Africa", estates: ["South C"] },
  { id: "inoorero", name: "Inoorero University", estates: ["Kiambu Road"] },
  { id: "aga_khan", name: "Aga Khan University", estates: ["Parklands"] },
  { id: "marist", name: "Marist International University College", estates: ["Karen"] },
  { id: "hekima", name: "Hekima University College", estates: ["Karen"] },
  { id: "kenya_highlands", name: "Kenya Highlands University", estates: ["Kericho"] },
  { id: "uzima", name: "Uzima University", estates: ["Kisumu"] },
  { id: "kmtc", name: "KMTC Nairobi (Kenya Medical Training College)", estates: ["Mbagathi", "Kenyatta", "Upper Hill", "Kibra"] },
  { id: "kmtc_mombasa", name: "KMTC Mombasa", estates: ["Mombasa", "Makadara"] },
  { id: "kmtc_kisumu", name: "KMTC Kisumu", estates: ["Kisumu"] },
  { id: "kmtc_nakuru", name: "KMTC Nakuru", estates: ["Nakuru"] },
  { id: "kmtc_eldoret", name: "KMTC Eldoret", estates: ["Eldoret"] },
  { id: "ksms", name: "Kenya School of Government", estates: ["Lower Kabete", "Kabete"] },
  { id: "kst", name: "Kenya School of Law", estates: ["Karen"] },
  { id: "kiswahili_college", name: "Kenya Institute of Mass Communication (KIMC)", estates: ["South B", "Mombasa Road"] },
  { id: "kibabii_poly", name: "Nairobi Technical Training Institute", estates: ["Ngara"] },
  { id: "kabete_poly", name: "Kabete National Polytechnic", estates: ["Kabete", "Kangemi"] },
  { id: "ktti", name: "Kenya Technical Trainers College (KTTC)", estates: ["Gigiri", "Runda"] },
  { id: "eldoret_poly", name: "Eldoret National Polytechnic", estates: ["Eldoret"] },
  { id: "kisumu_poly", name: "Kisumu National Polytechnic", estates: ["Kisumu"] },
  { id: "nyeri_poly", name: "Nyeri National Polytechnic", estates: ["Nyeri"] },
  { id: "meru_poly", name: "Meru National Polytechnic", estates: ["Meru"] },
  { id: "kitale_poly", name: "Kitale National Polytechnic", estates: ["Kitale"] },
  { id: "thika_tti", name: "Thika Technical Training Institute", estates: ["Thika"] },
  { id: "rift_valley_tti", name: "Rift Valley Technical Training Institute", estates: ["Eldoret"] },
  { id: "kenya_coast_poly", name: "Kenya Coast National Polytechnic", estates: ["Mombasa"] },
  { id: "sigalagala", name: "Sigalagala National Polytechnic", estates: ["Kakamega"] },
  { id: "kiambu_ii", name: "Kiambu Institute of Science and Technology", estates: ["Kiambu"] },
  { id: "utalii", name: "Kenya Utalii College", estates: ["Ruaraka", "Thika Road"] },
  { id: "kca_college", name: "Kenya Institute of Management (KIM)", estates: ["South C"] },
  { id: "kasneb_college", name: "Kenya School of Monetary Studies", estates: ["Ruaraka"] },
  { id: "kpc", name: "Kenya Polytechnic University College", estates: ["CBD", "Nairobi CBD"] },
  { id: "kwa_college", name: "Kenya Wildlife Service Training Institute", estates: ["Naivasha"] },
  { id: "pioneer", name: "Pioneer International University", estates: ["Dagoretti"] },
].sort((a, b) => a.name.localeCompare(b.name));

/** Every campus this home suits: the provider's tag, plus campuses whose student areas include its estate. */
export function campusesFor(p: Pick<Property, "estate" | "nearbyLandmarks"> & { campus?: string | undefined; subcounty?: string | undefined }): string[] {
  const estate = (p.estate || "").toLowerCase();
  const sub = (p.subcounty || "").toLowerCase();
  const marks = (p.nearbyLandmarks || []).join(" ").toLowerCase();
  const near = CAMPUSES.filter((c) => c.estates.some((e) => e.toLowerCase() === estate || (!!sub && e.toLowerCase() === sub)) || marks.includes(c.name.toLowerCase())).map((c) => c.id);
  const tagged = p.campus && CAMPUSES.some((c) => c.id === p.campus) ? [p.campus] : [];
  return [...new Set([...tagged, ...near])];
}

/** The campus to show on a card: the provider's tag first. */
export function campusFor(p: Parameters<typeof campusesFor>[0]): string | undefined {
  return campusesFor(p)[0];
}

export const campusName = (id?: string) => CAMPUSES.find((c) => c.id === id)?.name;

/** Kenyan rule of thumb: keep rent to about a third of take-home pay. */
export const AFFORDABLE_SHARE = 0.3;
export function affordableRange(monthlyPay: number, otherCosts = 0) {
  const pay = Math.max(0, Number(monthlyPay) || 0);
  const free = Math.max(0, pay - Math.max(0, Number(otherCosts) || 0));
  const max = Math.floor((Math.min(pay * AFFORDABLE_SHARE, free) || 0) / 500) * 500;
  return { min: Math.floor(max * 0.6 / 500) * 500, max };
}

/** Rent plus upfront move-in money people usually need (deposit + first month). */
export function moveInEstimate(rent: number, depositMonths = 1) {
  return Math.round(rent * (1 + depositMonths));
}

const kes = (n: number) => `KES ${new Intl.NumberFormat("en-KE").format(n)}`;

/** Short, emoji-led message that reads well in a WhatsApp chat bubble. */
export function whatsappMessage(p: Property & { sharedRoom?: boolean | undefined }, url: string) {
  const unit = p.priceUnit === "/night" ? "night" : p.type === "commercial" ? "month" : "month";
  const rooms = p.type === "commercial" ? (p.sizeSqft ? `${p.sizeSqft} sq ft` : "Business space")
    : p.bedrooms === 0 ? "Bedsitter / studio" : `${p.bedrooms} bedroom${p.bedrooms === 1 ? "" : "s"}`;
  const lines = [
    `🏠 *${p.title}*`,
    `📍 ${[p.estate, p.county].filter(Boolean).join(", ")}`,
    `💰 ${kes(p.price)} / ${unit}`,
    `🛏 ${rooms}${p.sharedRoom ? " · shared" : ""}`,
    p.verified ? "✅ Verified on KejaSure" : null,
    "",
    `See photos and request a viewing: ${url}`,
    "_KejaSure — Pata Keja, Be Sure._",
  ];
  return lines.filter((l) => l !== null).join("\n");
}

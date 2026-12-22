import { serviceExtras, type PortfolioProject, type ServiceReview } from "./sample-extras";

export interface ServiceProvider {
  id: string;
  name: string;
  category: string;
  rating: number;
  reviews: number;
  responseSpeed: string;
  areaServed: string;
  tier: "Basic" | "Pro" | "Premium";
  boosted: boolean;
  boostKind?: "silver" | "gold" | "hotdeal";
  subServices?: string[];
  busyNow?: boolean;
  avatar: string;
  description: string;
  price?: string;
  availability?: string;
  lat?: number;
  lng?: number;
  jobCapacity?: number;
  recentReviews?: ServiceReview[];
  portfolio?: PortfolioProject[];
}

// The same example providers the website shows, generated from its sample set.
export const sampleServices: ServiceProvider[] = [
 {
  "id": "s1",
  "name": "SwiftMovers KE",
  "category": "Movers",
  "rating": 4.8,
  "reviews": 234,
  "responseSpeed": "< 5 mins",
  "areaServed": "Nairobi & Environs",
  "tier": "Premium",
  "boosted": true,
  "avatar": "🚛",
  "description": "Professional moving services across Nairobi",
  "price": "From KES 5,000",
  "availability": "Same day"
 },
 {
  "id": "s2",
  "name": "CleanPro Solutions",
  "category": "Cleaners",
  "rating": 4.6,
  "reviews": 189,
  "responseSpeed": "< 15 mins",
  "areaServed": "Nairobi",
  "tier": "Pro",
  "boosted": false,
  "avatar": "🧹",
  "description": "Deep cleaning and regular housekeeping",
  "price": "From KES 2,500",
  "availability": "Next day"
 },
 {
  "id": "s3",
  "name": "PowerFix Electricals",
  "category": "Electricians",
  "rating": 4.9,
  "reviews": 312,
  "responseSpeed": "< 10 mins",
  "areaServed": "Nairobi, Kiambu",
  "tier": "Premium",
  "boosted": true,
  "avatar": "⚡",
  "description": "Licensed electricians for all installations",
  "price": "From KES 1,500",
  "availability": "Same day"
 },
 {
  "id": "s4",
  "name": "PipeMaster Plumbing",
  "category": "Plumbers",
  "rating": 4.5,
  "reviews": 156,
  "responseSpeed": "< 20 mins",
  "areaServed": "Nairobi",
  "tier": "Pro",
  "boosted": false,
  "avatar": "🔧",
  "description": "Emergency and scheduled plumbing services",
  "price": "From KES 1,000",
  "availability": "2 hours"
 },
 {
  "id": "s5",
  "name": "NetConnect KE",
  "category": "Internet Installers",
  "rating": 4.7,
  "reviews": 278,
  "responseSpeed": "< 30 mins",
  "areaServed": "Nairobi, Mombasa",
  "tier": "Premium",
  "boosted": false,
  "avatar": "📡",
  "description": "Fiber and WiFi installation specialists",
  "price": "From KES 3,000",
  "availability": "Next day"
 },
 {
  "id": "s6",
  "name": "GuardPro Security",
  "category": "Security",
  "rating": 4.8,
  "reviews": 198,
  "responseSpeed": "< 10 mins",
  "areaServed": "Nationwide",
  "tier": "Basic",
  "boosted": false,
  "avatar": "🛡️",
  "description": "CCTV, alarms, and guard services",
  "price": "From KES 8,000/mo",
  "availability": "48 hours"
 },
 {
  "id": "s7",
  "name": "BrushMasters Painters",
  "category": "Painters",
  "rating": 4.7,
  "reviews": 145,
  "responseSpeed": "< 30 mins",
  "areaServed": "Nairobi",
  "tier": "Pro",
  "boosted": true,
  "avatar": "🎨",
  "description": "Interior and exterior painting, wallpaper installation",
  "price": "From KES 3,000",
  "availability": "Next day"
 },
 {
  "id": "s8",
  "name": "PestAway Fumigation",
  "category": "Fumigators",
  "rating": 4.6,
  "reviews": 203,
  "responseSpeed": "< 1 hour",
  "areaServed": "Nairobi, Kiambu",
  "tier": "Premium",
  "boosted": false,
  "avatar": "🪲",
  "description": "Termite, cockroach, and bedbugs fumigation specialists",
  "price": "From KES 2,000",
  "availability": "Same day"
 },
 {
  "id": "s9",
  "name": "WoodCraft Carpenters",
  "category": "Carpenters",
  "rating": 4.8,
  "reviews": 167,
  "responseSpeed": "< 20 mins",
  "areaServed": "Nairobi",
  "tier": "Pro",
  "boosted": true,
  "avatar": "🪚",
  "description": "Custom furniture, cabinets, and woodwork repairs",
  "price": "From KES 2,500",
  "availability": "Next day"
 },
 {
  "id": "s10",
  "name": "GreenScape Gardens",
  "category": "Gardeners",
  "rating": 4.5,
  "reviews": 98,
  "responseSpeed": "< 45 mins",
  "areaServed": "Nairobi",
  "tier": "Basic",
  "boosted": false,
  "avatar": "🌿",
  "description": "Landscaping, lawn care, and garden maintenance",
  "price": "From KES 1,500",
  "availability": "Next day"
 },
 {
  "id": "s11",
  "name": "CoolBreeze AC Services",
  "category": "AC Repair",
  "rating": 4.9,
  "reviews": 221,
  "responseSpeed": "< 15 mins",
  "areaServed": "Nairobi, Mombasa",
  "tier": "Premium",
  "boosted": true,
  "avatar": "❄️",
  "description": "AC installation, servicing, and gas refill",
  "price": "From KES 3,500",
  "availability": "Same day"
 },
 {
  "id": "s12",
  "name": "KeyMaster Locksmiths",
  "category": "Locksmiths",
  "rating": 4.4,
  "reviews": 132,
  "responseSpeed": "< 10 mins",
  "areaServed": "Nairobi",
  "tier": "Pro",
  "boosted": false,
  "avatar": "🔑",
  "description": "Emergency lockouts, key cutting, and lock upgrades",
  "price": "From KES 800",
  "availability": "30 mins"
 },
 {
  "id": "s13",
  "name": "SteelWorks Welding",
  "category": "Welders",
  "rating": 4.6,
  "reviews": 89,
  "responseSpeed": "< 1 hour",
  "areaServed": "Nairobi, Kiambu",
  "tier": "Basic",
  "boosted": false,
  "avatar": "🔥",
  "description": "Gates, grills, window guards, and metal fabrication",
  "price": "From KES 2,000",
  "availability": "Same day"
 },
 {
  "id": "s14",
  "name": "BuildRight Masons",
  "category": "Masons",
  "rating": 4.7,
  "reviews": 176,
  "responseSpeed": "< 30 mins",
  "areaServed": "Nairobi & Environs",
  "tier": "Pro",
  "boosted": true,
  "avatar": "🧱",
  "description": "Construction, tiling, plastering, and renovations",
  "price": "From KES 3,000",
  "availability": "Next day"
 },
 {
  "id": "s15",
  "name": "Mama Gas Express",
  "category": "Other Services",
  "rating": 4.8,
  "reviews": 412,
  "responseSpeed": "< 10 mins",
  "areaServed": "Nairobi (Kilimani, Kileleshwa, Lavington)",
  "tier": "Pro",
  "boosted": true,
  "boostKind": "silver",
  "subServices": [
   "Gas Delivery",
   "Water Delivery"
  ],
  "avatar": "🔥",
  "description": "6kg & 13kg gas refills and 20L water bottles delivered to your door",
  "price": "From KES 250 delivery",
  "availability": "Within 1 hour"
 },
 {
  "id": "s16",
  "name": "Maji Safi Deliveries",
  "category": "Other Services",
  "rating": 4.6,
  "reviews": 187,
  "responseSpeed": "< 20 mins",
  "areaServed": "Nairobi (Roysambu, Kasarani, Ruiru)",
  "tier": "Basic",
  "boosted": false,
  "subServices": [
   "Water Delivery"
  ],
  "busyNow": true,
  "avatar": "💧",
  "description": "Treated drinking water in 10L and 20L bottles, plus bulk tank refills",
  "price": "From KES 150",
  "availability": "Same day"
 },
 {
  "id": "s17",
  "name": "Jikoni Fresh Eats",
  "category": "Other Services",
  "rating": 4.7,
  "reviews": 265,
  "responseSpeed": "< 15 mins",
  "areaServed": "Nairobi (Westlands, Parklands, Spring Valley)",
  "tier": "Premium",
  "boosted": true,
  "boostKind": "gold",
  "subServices": [
   "Food Delivery",
   "Grocery Delivery"
  ],
  "avatar": "🍲",
  "description": "Home-cooked Kenyan meals and fresh market groceries delivered daily",
  "price": "Meals from KES 350",
  "availability": "11am – 9pm"
 },
 {
  "id": "s18",
  "name": "Boda Errands KE",
  "category": "Other Services",
  "rating": 4.5,
  "reviews": 143,
  "responseSpeed": "< 10 mins",
  "areaServed": "Nairobi CBD & Environs",
  "tier": "Pro",
  "boosted": false,
  "subServices": [
   "Parcels & Errands",
   "Grocery Delivery"
  ],
  "avatar": "📦",
  "description": "Parcel drop-offs, shopping runs and quick errands by boda",
  "price": "From KES 200",
  "availability": "Within 45 mins"
 },
 {
  "id": "s19",
  "name": "TakaTaka Green Collectors",
  "category": "Other Services",
  "rating": 4.4,
  "reviews": 96,
  "responseSpeed": "< 1 hour",
  "areaServed": "Nairobi (South B, South C, Langata)",
  "tier": "Basic",
  "boosted": true,
  "boostKind": "hotdeal",
  "subServices": [
   "Garbage Collection"
  ],
  "avatar": "♻️",
  "description": "Weekly household garbage pick-up with recycling sorting",
  "price": "From KES 500/mo",
  "availability": "Weekly schedule"
 }
];

for (const provider of sampleServices) Object.assign(provider, serviceExtras[provider.id]);

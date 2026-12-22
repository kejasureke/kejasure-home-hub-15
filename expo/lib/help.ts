// The website's Help & Support wording, kept word for word so both give the same answers.
export const faqs: { q: string; a: string }[] = [
  { q: "What categories can I browse on KejaSure?", a: "KejaSure covers six segments: Rentals (long-term homes), Short Stays (nightly Airbnb-style bookings), Corporate Stays (furnished homes for expats, NGOs and professionals), Business Spaces (shops, offices, godowns and showrooms), and Services (movers, cleaners, electricians, plumbers and other home pros). Use the filter button to switch between them." },
  { q: "What's the difference between Short Stays and Corporate Stays?", a: "Short Stays are nightly bookings (1+ nights) ideal for tourists and weekend getaways. Corporate Stays are premium furnished rentals for monthly/extended stays, tailored for expats, NGO staff and corporate professionals — usually with workspace, fast Wi-Fi and concierge support." },
  { q: "How do Business Spaces work?", a: "Business Spaces (Commercial) covers shops, offices, godowns and showrooms. You can filter by square footage, loading bay access, parking and zoning. Booking and contact-unlock works the same as residential rentals." },
  { q: "How do I book a service provider?", a: "Open the Services category, pick a service type (e.g. Movers, Cleaners, Plumbers), choose a verified provider, and tap Book. You'll select a date/time and the provider will confirm — contact details unlock once they accept." },
  { q: "How do I get a landlord's or host's contact?", a: "KejaSure is free for tenants. Send a viewing, stay or service request. Once the landlord, host or service provider accepts, their phone and chat unlock automatically inside the app." },
  { q: "Is KejaSure free to use?", a: "Yes. Tenants can browse and send viewing, stay or service requests for free. Landlord and provider contacts only unlock after your booking is accepted." },
  { q: "What subscription plans are available?", a: "Only landlords, agencies, stay hosts and service providers have monthly plans. Tenants never need a plan or subscription." },
  { q: "How does identity verification (KYC) work?", a: "Go to Profile → Verification. Tier 1 is phone (OTP), Tier 2 is National ID + selfie via smile.id, and Tier 3 is Business verification (certificate of registration + CR12) for agencies and companies. Most checks complete in under a minute." },
  { q: "What do the verification badges mean?", a: "Blue = Phone Verified (Tenant), Green = ID Verified (Individual landlord/host), and Gold = Business Verified (Agency or registered service provider). Always look for at least a green badge before booking." },
  { q: "How do I spot a scam listing?", a: "Each listing shows a Scam Risk score based on verification, pricing and host activity. Avoid listings with 'Unverified' badges, prices far below market, or hosts pushing you to pay outside the app. Never send rent or a deposit to an individual before viewing and agreeing the terms." },
  { q: "Can I list my property on KejaSure?", a: "Yes. Choose the Landlord, Agency or Stay Host role at signup, complete verification, then use the 5-step listing wizard (Details → Location → Amenities → Media → Review) to publish." },
  { q: "How do I boost my listing for more views?", a: "From your dashboard, open any active listing and tap Boost. Pick a boost type and your listing gets a premium ribbon plus priority placement in the feed and map." },
  { q: "Can I edit or pause a listing?", a: "Yes — open your dashboard, tap the listing, then choose Edit, Pause or Delete. Paused listings stop receiving booking requests but stay saved for later." },
  { q: "How do payments work?", a: "Plans and boosts are bought through the App Store or Google Play. KejaSure does not collect or hold rent, deposits, viewing fees or service payments." },
  { q: "Can I pay rent or deposit through KejaSure?", a: "No. To protect both sides, KejaSure does not handle rent or deposit transfers between tenants and landlords. Always pay these directly to the landlord after viewing and signing the lease." },
  { q: "How do I report a fake listing or bad host?", a: "Contact Help & Support with the listing link or the person’s name and details of your concern. Never send your PIN or SMS code. Our team can review suspicious activity." },
  { q: "What happens if I'm scammed?", a: "Open Profile → Disputes & Safety, file a dispute and upload evidence (screenshots, receipts). Our team investigates within 48 hours and works with authorities for confirmed fraud cases." },
  { q: "Can I get a refund?", a: "Contact Help & Support about subscription payment or refund issues. Refunds for store purchases are handled by Apple or Google. Applicable consumer rights still apply." },
  { q: "How do price drop alerts work?", a: "Save any listing as a favourite or tap the bell icon to track its price. You'll get an in-app notification (and SMS) the moment the host lowers the rent or nightly rate." },
  { q: "How do I compare two properties?", a: "Open any listing, tap Compare, then pick a second property. You'll see a side-by-side breakdown of price, size, amenities and a colour-coded winner." },
  { q: "Can I switch roles (e.g. tenant to landlord)?", a: "Yes. Open Profile and tap the Role Switcher to move between Tenant, Landlord, Agency, Stay Host and Service Provider modes. Each role has its own dashboard and tools." },
  { q: "How do notifications work?", a: "KejaSure sends in-app and SMS notifications for new messages, booking updates, price drops and verification status. Manage them under Settings → Notifications." },
];

export const contactChannels = [
  {
    label: "Live Chat (WhatsApp)",
    desc: "Chat with us on WhatsApp",
    detail: "Available 8AM - 10PM EAT",
    href: "https://wa.me/254700535287?text=Hi%20KejaSure%20support%2C%20I%20need%20help%20with...",
  },
  { label: "Email Support", desc: "support@kejasure.ke", detail: "Response within 24 hours", href: "mailto:support@kejasure.ke" },
] as const;

/** FAQs whose question or answer holds every word typed. */
export function searchFaqs(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return faqs;
  return faqs.filter((faq) => words.every((word) => `${faq.q} ${faq.a}`.toLowerCase().includes(word)));
}

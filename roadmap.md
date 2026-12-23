# Native mobile transition
- [x] Clean up migrated-version rollback deployments and unused Deno helpers after verifying the published TanStack app; retain desktop linking, photo verification and external callbacks. Remove the obsolete SPA desktop exporter and superseded test-setup backup; preserve migration audit artifacts.
- [x] Upgrade the web app to TanStack Start; 116 tests, strict types, page serve checks and phone/desktop runtime checks passed. External Cloud callers retain their addresses; authenticated SMS/identity/purchase tests on real devices remain required.
- [x] Add the native phone app (expo/) in KejaSure's dark green look: Homes (search, Rentals/Short stays/Business), home page and Saved homes kept on the phone; Quick view browse/search/open/save/reopen checks pass. Not checked on an iPhone or Android phone.
- [x] Native phone app requests: published homes load from the server ahead of the examples; each home has a Request Viewing / Book Stay button; a request screen (date and time, or check-in, check-out, guests and an estimate) sends real requests; My Bookings (Pending / Accepted / Past / All) lists and cancels them, with its count on the Profile card. Example homes answer "Sample listing". Checked in Quick view with example published homes; against the real server only the empty list and a refused request were checked, because no home is published yet.
- [x] Native phone app, full comparison with the website (Dec 2026) — built: Notifications with the bell and unread count (swipe to remove on phones), New Listing Alerts, share / report / block on each listing, reviews (only after an accepted request) and Similar listings, Blocked users, app lock with Face ID / fingerprint, and the provider side: Dashboard with the requests inbox (accept, decline, mark taken / done), My listings (still available, taken, available again, busy and jobs for services) and the listing form with photos from the phone's library. Checked in Quick view with example data; unauthenticated calls are refused. Photos, app lock and swipe need a new phone build and are unchecked on a phone.
- [x] Native phone app, second pass on what the website has (Dec 2026) — built: app icon as the white mark on green (plus Android adaptive icon), Disputes & Safety (file about a booking, track status), Linked computers (scan the desktop code with the camera, approve, unlink), Verification (ID or business document, both sides and a selfie from the camera; shows "under review" until the server approves), Price Drop Alerts for saved homes (kept on the phone), Reschedule for a request still waiting, private viewing notes and the move-in checklist on accepted viewings, the review button after a completed booking, GPS pin on the listing form, "My location" on the map, and live service providers listed ahead of the examples with real service requests. Quick view checks pass with example data; unauthenticated calls are refused. The camera scanner, GPS and "My location" need the new phone build and are unchecked on a phone; verification was not sent to the real identity service.
- [x] Native phone Scam Check (Profile): a number or a listing link; numbers and published listings are judged on real member reports only (count, most common reason, takedown — never who reported or whether the number has an account), listings also on what they show. The service was tried as a test user and the screen signed out in Quick view; a flagged number was not seen on screen because no reports exist yet. The website's Scam Check still uses example numbers.
- [ ] Native phone app, still missing from the website: provider plans and boosts (store purchases), push notifications (needs the owner's Firebase project), Kiswahili, the welcome tour, video tours (no real videos exist yet), booked nights crossed out in the stay calendar, and the Settings controls for notification choices, low-data mode and language. Admin stays on the website.
- [ ] Build a real device proof for the phone app and website: the owner chose to keep the device check (ATTESTATION_MODE) strict, and neither sends a proof yet, so every viewing, stay and service request is refused on both until this exists. Do not relax the setting.
- [x] Native phone app Profile rebuilt from the web app: verification ring with initials, name (first and last, asked once), phone, "Phone verified", Active Mode switcher (five modes, remembered on the phone), menu cards, Follow us and Sign Out; new Saved Searches, Settings (share, legal pages, Delete Account) and Help & Support (searchable FAQs, WhatsApp, email, socials) screens. Checked in Quick view only, with an example name and phone.
- [ ] Phone Profile and Settings, not brought over: Subscription Plans and Boost Listings (store products), the trust ladder, and Settings controls for notification choices, visibility, low-data, appearance and language; Help lacks Feedback (it sends nothing on the website).
- [x] Native phone app Messages rebuilt from the web app: unread count, search, All/Unread/Landlords/Services, role and property on each row, touch-and-hold to mark unread or archive, New Message, and a conversation with the booking lock, warnings, moderation notes, quick replies, report and phone reveal; round Chats icon. Checked in Quick view with example chats only.
- [ ] Phone Messages: try a real accepted chat end to end (the reviewer account has none), then on an iPhone and an Android phone. Mute and Block are left out until notifications and a real block exist on the phone.
- [x] Native phone app Explore rebuilt from the web app: five tabs, type/budget/neighbourhood tiles, service categories and Top Rated, search, Quick filters and Area Insights. Checked in Quick view only.
- [x] Native phone app: five-icon bottom bar (Home, Explore, Saved, Chats, Profile/Login), Explore by type/budget/area, SMS-code sign-in on the existing accounts, profile with name edit, sign out, policies and in-app account deletion, and live chats (list, thread, send, mark read). Quick view checks pass with the reviewer account, including wrong-code refusal and staying signed in after reload; the chat thread itself is unchecked because that account has no conversations, and nothing is checked on an iPhone or Android phone.
- [x] Native phone Home rebuilt from the website: greeting with first name and tagline, search with recent/trending and filter count, filter chips, All homes/Shared/Students with campus picker, KejaSure AI Match (with budget guide), Area Intel reports, five tabs (Rentals, Short Stays, Business Spaces, Corporate Stay, Services), business and service categories, Recently Viewed/Recommended/Nearby rails, Featured and All lists, Refine screen with location. Quick view checks pass signed out; the signed-in name in the greeting and iPhone/Android are unchecked. The app now always opens on Home (it could open on Chats before).
- [x] Native phone Home: Compare (pick two, winner and 13 rows), My Searches row (save, apply, remove with undo, kept on the phone), pull to refresh, and service cards with reviews, portfolio and the request button (sign-in note when signed out; date, time, place and summary when signed in). Quick view checks pass; pull to refresh and portfolio photos could not be checked there. Example providers cannot receive requests, as on the website.
- [x] Native phone Map with a real map (owner's choice over the website's drawn one): Apple Maps on iPhone, Google Maps on Android, pins for rentals, short stays and providers, filter chips and a card that opens the home. Where no map can be drawn the same places show as a list (checked in Quick view). The real map, its filters and a pin opening its card were checked on an iPhone simulator; Android is unchecked. Also fixed the phone opening on Chats instead of Home (found on the simulator).
- [ ] Android map needs the owner's Google Maps key in the phone app's settings; until then Android shows the list.
- [ ] Native phone app, still missing from the website: live listings and viewing/booking requests (the listings table is empty, so the app shows the website's example homes), My requests, notifications, PIN/biometric unlock, reviews, reports and blocking, Kiswahili, verification, and provider tools (dashboards, listing form).
- [ ] Native store purchases for provider plans and boosts — needs the store products and RevenueCat setup from the owner.
- [ ] Remove Despia packages and code from the website — only after the native app covers sign-in, requests, chats and purchases, because today's phone app still runs through Despia.
- [ ] Replace the installed desktop screen export pipeline for the upgraded web app; the old SPA export script cannot package these pages.

# v1 payment cleanup
- [x] Remove tenant subscription plans, prices, terms, purchase routes and paid-request wording; tenants request and chat free after acceptance.
- [x] Remove legacy mobile-money checkout code, abandoned payment animation, credentials, styling and orphaned booking-payment fields.
- [ ] Permanently delete two legacy payment records and their retired table/receipt fields — the deletion migration was declined; the storage is marked deprecated and its data remains unchanged.

# Kenyan house-hunting improvements
- [x] Add the three-pending-viewing limit to the mobile request screen; limit and freed-slot checks pass.
- [ ] Enforce the three-request limit across phones — current request screen saves only locally; blocked by frontend-only scope.
- [ ] Preserve access for paid-origin, late-accepted viewings — requires account-verified entitlement changes outside frontend-only scope.
- [x] Align free-plan labels with contact locks, gate service bookings and remove simulated booking acceptance; signed-out contact/booking checks passed even with cached acceptance.
- [x] Close unpaid tenant contact leaks across caretaker cards, bookings and chats; paid/acceptance/expiry tests pass.
- [ ] Verify contact locks using a real signed-in tenant — blocked by no requesting-user preview session.
- [x] Add availability timestamps, status controls and freshness filtering.
- [x] Add disclosed upfront/recurring costs and missing-cost labels.
- [x] Add destination-based commute notes with explicitly labelled estimates.
- [x] Add private viewing notes, photos and visited-home comparison.
- [x] Add persisted low-data browsing with manual photo loading.
- [x] Add structured house rules and renter filters.
- [x] Verify mobile provider save/read-back and renter flows; clearly label supplemental data as phone-only.
- [ ] Shared provider confirmations, delivered change reports and calculated commute routes — blocked by frontend-only scope; not part of this UI delivery.

# App language
- [x] Persist language and translate Settings, navigation, Home, Explore, Profile, chats, bookings, plans, listing details, filters, welcome and tour screens.
- [x] Verify switching to Kiswahili, navigating, reopening and returning to English in the mobile preview.
- [ ] Finish remaining dashboard, authentication, support, legal and secondary-screen translations; current coverage is partial.
- [ ] Verify account-specific translated flows — blocked by no available requesting-user preview session.

# Store readiness
- [x] Route all provider upgrades through the shared plan/store flow and add renewal, cancellation and policy disclosures; four role-specific purchase handoffs tested, signed-in phone screens and desktop isolation checked. Real native purchases still require the store setup below.
- [x] Remove simulated identity results and missing-photo advancement; show review status until server approval. Pending/approved/rejected/cancelled-capture tests pass; browser file selection and simulated pending response checked, not a live Smile ID approval.
- [ ] Real-only listings and evidence-based neighbourhood scores — deferred by the owner for later.
- [x] Expand the shared public/signup/Settings privacy policy with data-use, device-linking, hosting-cookie and current visitor-analytics disclosures.
- [ ] Finalize personal-data retention periods — waiting on the owner's actual retention policy, including identity documents and post-deletion records.
- [ ] Use https://app.kejasure.ke/privacy on the store listing after connecting the domain and publishing; the hostname currently does not resolve.
- [x] Add Settings privacy/data disclosures and public policy URLs accessible without signup.
- [x] Replace the inactive deletion button with honest deletion-request instructions and email action.
- [x] Align conflicting policy and support copy with the connection-only, subscriptions-only model.
- [x] Record store checklist and verify public policy/deletion navigation on mobile and desktop.
- [ ] Actual deletion and enforced reporting/blocking — blocked by frontend-only scope; require operational processing and account-data changes.
- [ ] Store billing and console declarations — require a billing decision, owner-approved privacy facts and store-console/native-build access.
- [ ] Authenticated Settings end-to-end verification — public checks passed; authenticated Settings flow not verified.- [x] Server-enforced booking rules: active plan required, max 3 pending per account, provider-only accept/decline/complete (contact scoping intentionally skipped: active plan unlocks everything)

# Fair availability
- [x] Rentals: mark as taken (Taken badge 3 days, close requests, tell savers)
- [x] Short stays: block accepted dates, close overlapping requests
- [x] Services: busy status, jobs-at-once, full time slots
- [x] Fair turns ordering + request expiry (services 2h, homes 24h)
- [x] Real provider request inbox (accept/decline) in every dashboard

# Desktop app (Tauri v2)
- [x] Connect installed desktop bridge only with isDesktop=true; background enquiry/booking/message notifications and native-only files; 63 focused checks pass. Actual OS dialogs/notifications still require Mac/Windows verification.
- [x] Save an account-scoped, allowlisted portfolio below 12 MB; a signed-in test agency's own draft and loaded photo (4.2 MB) reopened after network failure/offline, with savedAt and read-only controls; empty-cache and reconnection checks passed.
- [x] Export root-relative index.html/assets ZIP without a service worker or Lovable badge; packaged phone-link startup rendered at 910×689 with no missing assets/errors; phone/Despia isolation verified with a simulated bridge.
- [x] Give native/wide desktop windows system typography, persistent workspace navigation, contained windows and standard mouse interactions; verified with an authenticated agency test account at 1440px/1000px and a simulated native 600px window, including real CSV read-back, hover/selection/right-click, bounded form/Escape close, and phone/Despia isolation; 48 focused tests pass.
- [x] Compile out provider purchase UI (dashboard boost/premium quick actions, billing tabs, plan prices, listing-form plans prompt) from the installed desktop build; 104 tests pass, typecheck clean, rebuilt bundle carries no purchase entry points beyond translation-catalog terms.
- [ ] Sign desktop installers and complete each store listing's linked-workspace screenshots, privacy link and age rating — requires the owner's Apple/Windows signing identities, native builds and store-console access; hosted-site Apple approval remains uncertain.
- [x] Connect the optional desktop native bridge for enquiry/message notifications, unread badges, photo/document picking, report saving and secure actions; 42 focused tests pass, with test-account cancellation, original-photo save/reopen, CSV handoff and phone isolation checked using a simulated bridge.
- [ ] Verify actual desktop system notifications, Dock/taskbar badges, file dialogs and Touch ID/Windows Hello — requires a Mac/Windows build exposing the bridge and native device access; the current checked-in wrapper does not expose it.
- [x] Remove desktop purchase entry points (including Profile's alternate dashboards), guard payment calls at action time, and verify 768/769px and Despia isolation; checked provider screens with a signed-in temporary test account. Existing paid calendar/CSV logic retained; populated paid-workspace checks remain blocked by no paid test portfolio.
- [x] Add provider desktop listings table, split inbox, calendar, confirmed price/description multi-listing edits and recorded-activity reports using existing account records; plans/purchases unchanged.
- [x] Verify desktop workspace navigation, filtering, confirmed bulk-edit save/read-back and CSV download using a signed-in temporary agency account; checked wide/small windows and mobile isolation.
- [ ] Verify populated calendar and two-person chat flow — no established test conversation/appointment available; empty views checked, shared chat logic unchanged.
- [x] Enforce desktop calendar/report/CSV/comparison operations and atomic multi-listing edits against server-verified role and active plan; signed-in Growth, Enterprise and expiry checks pass, including direct bulk-update denial and real edit/CSV read-back. Baseline owner-readable records and single-listing phone edits remain available; custom outputs from those records cannot be prohibited without changing essential phone access.
- [x] Inspect uploaded Tauri wrapper and prepare a clean source ZIP with 800×600 minimum window, corrected desktop description and native build instructions; startup redirect and phone-link screen checked at 800×600 and 1920×1080 without overflow.
- [x] Replace the default Tauri app icon with the KejaSure brand mark: macOS .icns, Windows .ico, Linux PNGs and Windows tiles, with a simplified 16–32 px variant; rendered output checked at 16/24/32/48/128/256.
- [ ] Prepare matching Windows/Mac installers — source is ready; Windows target/toolchain absent here, macOS requires a Mac, and signing plus native installation/phone-link verification remain pending.
- [ ] Shared team workspace — deferred until protected staff access is available; no simulated invitations.
- [x] Improve property/service sample resolution, remove private-note recompression and audit photo displays/uploads; verified 1920×1080, 1440×900, 720×720 and 393×852 at 2× density plus original-size private-photo save/reopen; existing records untouched.
- [x] Replace the fixed desktop column with fluid full-window layouts and responsive grids across mobile and desktop; verified at 1920×1080, 1440×900, 1000×700, 768×1024 and 393×852, including live resizing.
- [x] Remove the wide-screen phone-only blocker; desktop shell + centred column, mobile/Despia untouched.
- [x] Confirm the live site no longer ships the phone-only message.
- [x] Identify the uploaded Tauri setup: hosted-site wrapper loading kejasureapp.lovable.app; website updates need publishing, wrapper updates need native builds.
- [x] Click through every desktop screen (listing detail, chat, dashboards) at 1280x900 and 1000x700 — all open, no phone-only message.

# Store payments (subscriptions + boosts)
- [x] Remove legacy mobile-money checkout, client helpers and both deployed endpoints; preserve provider store purchases and safety warnings. Signed-in phone-browser checkout shows the store-only notice, desktop resize remains blocked, and no legacy payment requests occur. Actual native store purchases still require the setup below.
- [x] Desktop QR linking from phone (Settings → Linked computers)
- [ ] Waiting on user: also create subscription products in the stores
- [ ] Waiting on user: enable camera permission in Despia build for QR scanning
- [ ] Waiting on user: create boost products in App Store Connect, Google Play and RevenueCat (12 consumables: boost_<silver|gold|hotdeal>_<landlord|agency|host|service>)
- [x] Route boosts in Despia through store checkout and verified store activation; browsers and desktop have no alternative checkout.
- [ ] Store purchases go live — waits on: RevenueCat project linked in Despia, matching products in App Store Connect / Google Play (codes in store_products), webhook URL + REVENUECAT_WEBHOOK_SECRET saved, then a sandbox test purchase on a phone.

# Store rejection follow-up
- [x] Fix OTP session creation; live test-code login succeeded, configured secret confirmed, old monitoring findings resolved.
- [x] Harden selected-product/expiry confirmation and retryable store-event writes; native purchase verification is blocked by missing RevenueCat webhook secret and external store setup.
- [x] Add checked associated-data/upload deletion; disposable OTP account, uploaded avatar and saved search removed and read back absent; Settings deletion also removed the moderator test account, listing and report (fresh session rejected). Provider copies, backups and financial retention remain external.
- [x] Improve moderation errors, real report IDs and honest review messaging; signed-in report/review/dismissal flow passed. Human staffing remains external.
- [x] Refresh store checklist with external requirements and desktop functionality recommendations.
- Profile photo (phone): upload, replace and remove work on your own Profile; still to do: show it to other people (chats, listing host card, provider requests) and on the website.

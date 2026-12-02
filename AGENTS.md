# Project Notes

## Safe areas / status bar
- Paid-access plan pickers must open in a body-level modal portal with their own scroll area and sticky back bar, so transformed listing containers cannot clip them or lose the reading position.
- Every full-screen overlay, sticky top header, and back-button bar must include safe-area top padding: use `pt-safe` (1.5rem base) or `pt-safe-compact` (0.75rem base) from `src/index.css` — never bare `pt-4`/`py-3` on an element that sits at the viewport top, or it hides under the phone's status bar in the Despia webview.
- `index.html` viewport meta must keep `viewport-fit=cover` (needed for `env(safe-area-inset-*)` to report real values).
- Despia editor status bar settings: Fullscreen Mode ON + Auto-Inject Safe Area OFF. The app applies `var(--safe-area-top)` itself; Despia injects the variables in every webview (leaving Auto-Inject on with Fullscreen on causes double padding).

## Despia wrapper
- Web app changes need only a publish (app loads from `https://kejasureapp.lovable.app`); wrapper-level changes (icon, splash, URL scheme, status bar settings, permissions) need a new Despia build.

## House-hunting extensions
- Use the shared viewing-limit helper for the mobile request-screen pending count; local booking state is not server-enforced account entitlement.
- Use the shared paid-access hook for contact and booking UI; require both a current account subscription and booking acceptance for phone reveals, because cached booking status alone is not paid entitlement.
- Profile plan labels and paid action gates use the same subscription window check; never reveal generated phone numbers or auto-accept bookings, because local simulations are not account entitlement or provider consent.
- Keep supplemental listing disclosures and private viewing notes in the shared house-hunting module; local-only observations must never imply a provider notification or a shared listing update.
- Low-data galleries mount images only on request; commute displays use provider estimates, never invented routes/fares.

## Legal content
- Translate app-owned display copy through the shared language store and catalog at render time; preserve canonical stored values and user-authored content so switching languages never changes account or listing data.
- Use shared LegalContent for signup, Settings and public policy pages to prevent conflicting disclosures.
- Public /privacy, /terms and /delete-account pages bypass onboarding and the app shell so store reviewers and former users can access them without an account.
- In-app deletion uses the delete-account function; public page keeps email fallback (stores require in-app deletion).
- Store apps never mention M-Pesa for plans/boosts (anti-steering).

## Services
- Keep the "Other Services" group and its sub-services in the shared service-categories module and store a listing's picks in its rules, so signup, listing form and client filters never drift apart.
- Request buttons and locked-contact messages take their wording from the shared request-copy module (per listing type and service offer), so cards, sheets and notices stay consistent.

## Provider plans
- Active-listing caps live in the subscription plans table and are enforced by a listings trigger; plan payments must match plans by role and tier, because tier names repeat across provider types.
- Store product grants are resolved server-side and activated only by the verified store webhook, because client purchase callbacks can be forged.
- Verification flags on profiles are written only by backend functions or admins (a profiles trigger reverts other changes), because badges are trusted by other users.

## Fair availability
- Booking conflicts (taken homes, overlapping stay nights, full service slots, request expiry) are enforced by the bookings and listings triggers, and auto-closed requests carry a close reason; the app's shared availability module only mirrors these rules for display, because local state can't stop two tenants getting the same slot.
- Provider inboxes read requests through the incoming-requests database function, so providers see only a tenant's first name, never the full profile.

## Desktop layout
- Desktop tools: src/components/desktop/AGENTS.md.
- Installed-screen exports use a /tmp staging build with base / and no PWA; hosted phone builds keep their existing behaviour.
- Desktop premium operations use authenticated workspace RPCs and the listings bulk-edit trigger, because client display gates are bypassable; baseline owner records remain readable for essential phone workflows.
- Desktop mode (bridge or >768px, non-Despia) uses DesktopShell/DesktopFrame; collapsed nav keeps its own rail.

## Store payments
- Route every purchase through StoreCheckout; guard native purchase launch to Despia only, because browsers and desktop must never start checkout. No alternate payment helpers or M-Pesa endpoints.

## Desktop linking
- Route native desktop capabilities through desktopNative only with isDesktop=true outside Despia/phone browsers; preserve Despia paths because desktop presence must never override phone capabilities.
- Authenticate user-initiated desktop unlink/deletion actions, but never gate automatic revoked-session logout; cancellation must stop destructive actions without preventing remote revocation.
- Use one root desktop inbox listener with server-scoped conversation/request reads and deduplicated arrival notifications; derive native badges from unread messages, not demo or toast counters.
- Desktop never signs up or pays: it shows a QR from the device-link function and a signed-in phone approves it; the QR carries only a scan secret while the computer keeps a separate poll secret, so a photo of the QR cannot receive the session. Linked computers poll every 5s/on focus and sign out locally only.

## Moderation
- Blocks live in user_blocks; message and booking triggers reject blocked pairs both ways, and the app only hides blocked owners' listings, because client filtering alone can't stop contact.
- Reports always start open (trigger); 3 distinct reporters auto-archive a listing, and only admins can set or lift 'rejected' (takedown) or re-activate an auto-hidden listing, so owners can't undo moderation.
- Chat screening, edit locks and 3-report auto-hide live in DB triggers; UI only shows flags (clients insert directly).

## Guest browsing
- Mobile opens straight into browsing without an account; sign-up/login opens as an overlay only via openSignIn() (src/lib/guestGate.ts) from contact/request locks and the Chats/Profile tabs, because forced sign-up before browsing hurts first use. Desktop still requires phone linking.

## Store reviewer account
- otp-send gives REVIEWER_PHONE the fixed REVIEWER_CODE (secrets) without SMS, so store reviewers can sign in.

## Desktop store review
- Desktop mode hides every plan, boost, price-to-pay and upgrade prompt (profile, listing form, workspace tier labels/locks, help FAQs, chat notes), because store reviewers reject desktop apps that ask for money outside their store.
- Recheck shared desktop detection in payment actions so resizing can't bypass hidden controls.

## Store purchases
- Phone-app purchases go through Despia RevenueCat (`src/lib/storePurchases.ts`); access is granted only by the store-webhook function from `public.store_products`, because client purchase callbacks can be faked. Boosts attach to the listing recorded by `start_store_boost` just before purchase.
- Provider upgrade shortcuts open shared SubscriptionPlans in a body portal so every purchase includes terms and platform routing. Identity capture never generates a verdict; only server KYC approval completes verification.

- Account deletion uses checked application-data and Storage cleanup before auth removal; fail visibly rather than claiming partial cleanup succeeded.
- Phone-only controls use DESKTOP_BUILD gates so the desktop build compiles them out.

## Rental trust signals
- Availability confirmations (listings.availability_confirmed_at, 7-day freshness) and reply badges (provider_response_stats, min 3 real answers) are server-backed; never invent response times.
- Despia sets html[data-in-app] to drop website-only behaviour.

## Phone sign-in
- otp-send accepts only Kenyan mobile ranges (shared `supabase/functions/_shared/phoneGate.ts`, also used for the sign-up hint), because foreign, landline and toll-free numbers are how throwaway internet-call numbers get in; no paid carrier lookup by owner choice.

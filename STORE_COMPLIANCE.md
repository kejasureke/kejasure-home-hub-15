# KejaSure store-readiness checklist

Reviewed 30 November 2026. Not a certification or approval guarantee.

## Verified in this review
- OTP verification creates a real signed-in session using the existing internal email identity; phone numbers remain on profiles, not the disabled native phone-login provider.
- OTP_PASSWORD_SECRET is configured; its old startup failure did not reproduce.
- Legacy mobile-money checkout and deployed endpoints are deleted. Store purchases remain Despia-only; desktop never checks out.
- Account deletion checks errors, removes application messages and saved data, and removes upload bytes through Storage before deleting the account. A disposable OTP account with an avatar upload and saved search was deleted; all three read back as absent.
- Store purchase records remain separately retained. This does not erase backups or processor-held copies or cancel store subscriptions.
- Purchase confirmation matches the selected plan/boost and requires current access. Store event failures return retryable errors instead of false success; duplicate handling distinguishes completed events from incomplete processing.
- Listing reports use actual saved report IDs; sample reports and fake screenshot attachments no longer claim success. A real report was submitted, read back, reviewed and dismissed through the UI.
- Moderation loading/save errors are visible rather than appearing as empty queues or successful actions. Unsupported guaranteed response times were removed from touched report/dispute surfaces.

## Owner / external requirements
1. **Store billing:** configure all 8 subscription products and 12 boost products using the exact public store catalog IDs. Connect RevenueCat to Despia and both stores. Save REVENUECAT_WEBHOOK_SECRET securely and use the same value as the RevenueCat webhook Authorization header. The secure form was declined in this review; this remains missing. Point the webhook at this project's store-webhook endpoint. Test purchase, renewal, cancellation, restore, refund and retry on actual native builds. No real store transaction was performed here.
2. **Privacy:** finalise legal entity, monitored contact, retention periods, international processing, processor agreements and backup/provider deletion. Complete Apple privacy labels and Google Data Safety against actual SDK behaviour, not assumed defaults. Use https://kejasureapp.lovable.app/privacy and /delete-account after publishing.
3. **Despia:** verify camera/photo permission descriptions, SDK privacy manifests, required Android target level, permission-denial fallback, safe areas, notification routing and biometrics on the submitted builds. Despia does not automatically guarantee compliance.
4. **Content:** owner will replace sample content after database migration. Screenshots and advertised benefits must reflect supported, working features.
5. **Moderation operations:** assign a monitored support contact and a person to review reports and disputes. Blocking and report triggers exist; human response cannot be supplied by UI code. This review exercised listing-report submission/review, not every blocked-pair or abusive-language scenario.
6. **Reviewer access:** provide working reviewer phone/code securely in review notes; verify reviewer sign-in and phone-link access in the actual builds. Normal real-SMS delivery was not exercised in this review.
7. **Remaining device issue:** Project monitoring still reports landscape phone-browser logout under the explicit 769px desktop rule. It was outside the requested finding-1 fixes; decide whether phone-browser identity should override width before changing that rule.

## Desktop recommendation
The strongest functional improvement is to bundle the actual workspace into Tauri rather than loading the whole interface from the website. Keep hosted account data, but deliver listings, inbox, calendar and reports as installed app screens. Implement the optional native bridge in Rust for system notifications, unread badges, Open/Save dialogs and Touch ID/Windows Hello. Then add a secure offline read-only portfolio with explicit last-sync status and genuine network recovery; defer offline editing until conflict handling is designed. These are recommendations, not delivered changes, and do not guarantee Apple approval.

Sign Mac/Windows installers using the owner's signing identities, apply Mac sandbox/entitlements appropriate to the store build, and verify native installation, phone linking and capabilities. Complete real linked-workspace screenshots, privacy link and age-rating forms in each store.

## Official references
- Apple review: https://developer.apple.com/app-store/review/guidelines/
- Apple deletion: https://developer.apple.com/support/offering-account-deletion-in-your-app/
- Google User Data: https://support.google.com/googleplay/android-developer/answer/10144311
- Google account deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Google UGC: https://support.google.com/googleplay/android-developer/answer/9876937

Recheck current policy text and requirements at submission.

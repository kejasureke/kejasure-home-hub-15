# Photo quality audit

## Rule
Changing devices must not downgrade a photo's available detail. High-resolution originals are required for larger displays; no implementation can recover missing original detail or guarantee clarity at unlimited enlargement.

## Code-checked surfaces and outcomes
- HomeFeed: recent, recommended and nearby rails use property originals; shared sample sources upgraded from 800×600 to 1920×1440.
- PropertyCard: Home, Explore and Saved cards use SwipeableImageGallery, with unchanged original sources and upgraded shared samples.
- ListingDetail: original source in main gallery and fullscreen viewer; no thumbnail substituted.
- FullscreenImageViewer: original source and object-contain; zoom intentionally enlarges beyond source resolution and cannot guarantee unlimited sharpness.
- SwipeableImageGallery: source unchanged; fixed ignored eager-loading option for fullscreen use. Low-data preference still controls manual mounting, not compression.
- BlurImage: no source resizing; removed transient image blur filter and corrected load state per source, while retaining fade-in and watermark.
- SimilarListingsRail: uses first property original through BlurImage; samples upgraded via shared property source.
- AIPropertyMatch: uses original property cover; upgraded via shared sample source.
- CompareProperties: original galleries; upgraded via shared sample source.
- CompareSelectionModal: original source in 56-pixel thumbnail; follows rule.
- BookingRequestModal: original source in 56-pixel thumbnail; follows rule.
- MyBookingsScreen: stored original property image in 80-pixel thumbnail; existing sent/closed booking records unchanged.
- map/SelectedCard: original property gallery; follows rule with shared sample upgrade.
- ServiceCard: portfolio original source, including BeforeAfterSlider; previously 400-pixel sample URLs now reference a shared high-resolution catalog.
- BeforeAfterSlider: original sources, no resizing of files; follows rule with catalog upgrade.
- ServiceProviderDashboard: gallery, lightbox, new-project samples and before/after samples now share catalog; persisted existing portfolios not rewritten. Three unavailable sample URLs replaced with working high-resolution demo images.
- ViewingNotebook: removed 900-pixel / 65%-JPEG recompression for future private uploads; now reads original bytes. Existing private notes not migrated; existing storage-full error remains.
- ListingCRUD: reads selected files as original data URLs through imageIntegrity.fileToDataUrl; no compression.
- ListingPhotoIntegrity: original preview URL; follows rule.
- imageIntegrity: base64/data URL conversion preserves bytes; dimension inspection does not alter image.
- liveListings: original blobs uploaded, original signed URLs read back; follows rule.
- backend storage helpers: avatar/listing/KYC file upload unchanged; no resizing.
- kyc/smileid and smileid-submit: original bytes converted/stored, no dimension reduction.
- listing-image-verify: 9×8 hash and 768-pixel AI preview are analysis-only copies; do not overwrite the displayed original.
- ChatScreen: attachment URL retained, but current UI shows an attachment placeholder rather than an actual photograph; unrelated unfinished display left unchanged.
- chat-send: saves provided attachment URL unchanged; no image processing.
- SplashScreen, WelcomeScreens, DesktopShell and BlurImage watermark: brand logos, not property photos; unchanged.
- registerSW: registration only; no image transformation. No public/sw.js currently exists.
- Database migrations: search for resize, compress, thumbnail and image_url found no photo-processing paths; no database changes made.

## Verification
- Browser at 2× density: 1920×1080, 1440×900, 720×720 and 393×852 loads 1920×1440 property samples with CSS filter `none`.
- Private notebook: select real 1920×1440 JPEG, save, reopen; dimensions remain 1920×1440.
- Eleven downloaded portfolio photos are 1920 pixels wide, stored through the asset CDN; four regenerated property samples are 1920×1440.
- Build log clean; no browser page errors in verified flows.
- Physical devices, authenticated provider publication and chat attachment rendering not exercised; upload preservation verified by reading their code.
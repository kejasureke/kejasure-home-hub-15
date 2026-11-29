# KejaSure desktop — Tauri v2

This is the existing hosted-site desktop wrapper, not an Electron replacement.
It opens https://kejasureapp.lovable.app and requires internet access.
The application identifier and storage origin are unchanged, preserving the existing desktop identity.

## Changes in this package

- Resizable window: 1280 × 800 initially, minimum 800 × 600 (previously 1024 × 700).
- The minimum stays above the website's desktop breakpoint so desktop phone-linking and no-purchase screens remain active.
- Marketplace description reflects phone linking, mobile purchases and no rent/deposit collection.
- Existing menus, icon files, navigation rules and release workflow are preserved.

The provider workspace lives in the website, not this wrapper. Publish the latest website changes before testing or distributing installers. A website update requires publishing; a wrapper update requires rebuilding the installer.

## Status

This ZIP contains SOURCE, not a Windows installer or a Mac application.
The wrapper's frontend redirect was built and checked in this environment.
Native compilation, installer signing, installation and phone-link/account checks on Windows/macOS have NOT been verified here.
No installer files or download links are invented or included.

## Build Windows (on a Windows computer)

Install Node.js 22.12+ (24 LTS recommended), Rust stable with the MSVC toolchain, Microsoft C++ Build Tools (Desktop development with C++) and WebView2.
Open a terminal in this folder:

```sh
npm ci
npm run tauri build -- --bundles nsis
```

Installer output: `src-tauri/target/release/bundle/nsis/`.
Sign the installer with your own Windows code-signing certificate before a public release. Unsigned builds may show an unknown-publisher warning. Never place certificate passwords or private signing keys inside this source package.

## Build Mac (on a Mac)

Install Node.js 22.12+ (24 LTS recommended), Rust stable and Xcode command-line tools.
Open Terminal in this folder:

```sh
npm ci
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run tauri build -- --target universal-apple-darwin --bundles app,dmg
```

Output: `src-tauri/target/universal-apple-darwin/release/bundle/`.
The universal build supports Apple Silicon and Intel Macs. The current signing identity is ad-hoc (`-`), NOT an Apple Developer identity. Public direct downloads need Developer ID signing and Apple notarization. Mac App Store submissions use a separate signing/distribution process. Keep private signing credentials outside the source package.

## Existing release workflow

The original `.github/workflows/release.yml` is included unchanged; it builds separate Intel Mac, Apple Silicon Mac and Windows artifacts as a draft release. Its store-build wording does not establish store approval, valid store signing or notarization. No workflow has been run from this environment.

## Before providing public downloads

1. Publish the latest KejaSure website.
2. Build and sign the native installers on the matching platforms.
3. Install each on a clean device; confirm startup, phone QR approval, existing profile, paid-plan workspace, listings, inbox, calendar and report downloads.
4. Resize and maximize; check no clipping or horizontal overflow at 800 × 600 and larger.
5. Test logout, reconnect, outside links, policy menus and offline/reconnect behavior.
6. Host the verified files and use their actual HTTPS URLs on kejasure.ke; list version, OS/architecture and file checksums.

Official build references:
- https://v2.tauri.app/start/prerequisites/
- https://v2.tauri.app/distribute/windows-installer/
- https://v2.tauri.app/distribute/macos-application-bundle/

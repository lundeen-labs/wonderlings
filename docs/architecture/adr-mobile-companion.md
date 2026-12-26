# ADR: Wonderlings mobile companion app

- **Status:** accepted, 2026-10-31; approved by the Product owner (Tyler Lundeen), 2026-10-31
- **Zoho:** Mathlings (JE-25) · LG01 (this decision), M02 (device matrix), M01 (scaffold)
- **Deciders:** Product owner (Tyler Lundeen), Engineering lead

## Context

Wonderlings ships as a web PWA (React 19 + Vite) and a Godot 4 Windows build. It now needs a mobile
companion: the same K-2 game installable from the App Store and Google Play, so a child can play on a
phone or tablet. The project's non-negotiables constrain the choice: accessibility-first (screen
readers, dyslexia font, reduce motion), COPPA-clean (no accounts, no child data leaving the device),
no ads or purchases, voice-first.

## Options

| | (a) Capacitor wrap of the React app | (b) Godot 4 mobile export | (c) Separate grown-up progress app |
|---|---|---|---|
| Screen readers | VoiceOver / TalkBack read the same DOM the web suite tests with axe | No: Godot's AccessKit support is desktop-only | Only for the grown-up |
| Codebase | One: the web build runs in WKWebView / Android WebView | A second game to keep at parity (LG10) | A second product plus a data channel |
| Child data | Stays in IndexedDB on the device; CSP `connect-src 'self'` still holds | On device | Needs a server or account to see a child's progress: COPPA scope |
| Size and speed | Bundle ships in the app; no network needed | Smaller runtime, faster rendering | n/a |
| Work to first build | Small (this branch) | Medium | Large |

## Decision

**(a) Capacitor 8 wraps the existing Vite build** (`capacitor.config.ts`, `android/`, `ios/`,
app id `com.lundeenlabs.mathlings`). The companion is the full child game plus the existing
parent-gated grown-up area; it is not a separate app.

- **Progress between devices:** the grown-up area's existing export/restore file (versioned JSON
  snapshot). The anonymous Firestore sync in pull request #2 is **not** shipped in the mobile build
  until the COPPA review (LG04) clears it.
- **Service worker:** registered in browsers only; inside the native shell the files are bundled
  and iOS WKWebView does not run service workers on Capacitor's app scheme (`src/native.ts`).
- **Orientation:** landscape only, locked natively (Android `sensorLandscape`, iOS landscape
  orientations plus `UIRequiresFullScreen`). Android 16 ignores orientation locks on tablets for apps
  targeting API 36 **unless the app is a game**, so the manifest declares `android:appCategory="game"`.
- **Push notifications:** none. Children's apps must not push (Apple Kids Category, Google Families).

## Device matrix (M02)

| Class | Device | OS floor | Why |
|---|---|---|---|
| Small phone | iPhone SE (3rd gen), 667x375 pt landscape | iOS 15.0 (Capacitor 8 floor) | Smallest drag targets |
| Large phone | Pixel 8, 915x412 dp landscape | Android 7.0, API 24 (Capacitor 8 minSdk) | Typical family phone |
| Tablet | iPad (10th gen), 1180x820 pt | iPadOS 15.0 | Primary target; matches the e2e `ipad-landscape` project |
| Low-end tablet | Amazon Fire HD 8 or Galaxy Tab A8 (2-3 GB RAM) | Android 11+ | Performance floor for the jungle art |

Build targets: Android compileSdk / targetSdk 36; iOS deployment target 15.0.

## Not applicable to Wonderlings

Wonderlings is single-user and local-first: one child's progress lives in IndexedDB on one device, and
moves between devices only as a grown-up's exported file. So:

- **Realtime updates (Zoho C28):** not applicable. No shared or multi-device live editing exists.
- **File and media storage (Zoho C13):** not applicable. The app stores no user files or uploads; the
  only file is the grown-up's own progress export, written to their device by the browser or share sheet.

If cloud sync (pull request #2) ships after the COPPA review (LG04), both are revisited.

## Consequences

- One accessible codebase serves web, PWA and both stores; the e2e suite gains phone viewports (LG13).
- Phones in landscape are short (375-412 px tall): the stage layout must keep every touch target at
  least 56 CSS px there (LG12).
- iOS builds need macOS: they run on a GitHub Actions macOS runner (M09), which needs working GitHub
  Actions billing on this private repository.
- The Godot build's future is decided separately (LG10); it is no longer needed for mobile.
